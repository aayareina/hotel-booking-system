from django.db import migrations


def create_triggers(apps, schema_editor):
    cursor = schema_editor.connection.cursor()
    vendor = schema_editor.connection.vendor

    if vendor == "postgresql":
        cursor.execute("""
            CREATE OR REPLACE FUNCTION hotel_booking_check_overlap()
            RETURNS TRIGGER AS $$
            BEGIN
                IF NEW.status <> 'cancelled' AND EXISTS (
                    SELECT 1
                    FROM hotel_booking AS booking
                    WHERE booking.id IS DISTINCT FROM NEW.id
                      AND booking.room_id = NEW.room_id
                      AND booking.status <> 'cancelled'
                      AND booking.check_in < NEW.check_out
                      AND booking.check_out > NEW.check_in
                ) THEN
                    RAISE EXCEPTION 'Overlapping hotel booking';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql;
        """)

        cursor.execute("""
            CREATE TRIGGER hotel_booking_no_overlap_insert
            BEFORE INSERT ON hotel_booking
            FOR EACH ROW
            EXECUTE FUNCTION hotel_booking_check_overlap();
        """)

        cursor.execute("""
            CREATE TRIGGER hotel_booking_no_overlap_update
            BEFORE UPDATE OF room_id, check_in, check_out, status
            ON hotel_booking
            FOR EACH ROW
            EXECUTE FUNCTION hotel_booking_check_overlap();
        """)

    elif vendor == "sqlite":
        for name, event in [
            ("hotel_booking_no_overlap_insert", "INSERT"),
            (
                "hotel_booking_no_overlap_update",
                "UPDATE OF room_id, check_in, check_out, status",
            ),
        ]:
            cursor.execute(f"""
                CREATE TRIGGER {name}
                BEFORE {event} ON hotel_booking
                WHEN NEW.status <> 'cancelled' AND EXISTS (
                    SELECT 1 FROM hotel_booking AS booking
                    WHERE booking.id <> NEW.id
                      AND booking.room_id = NEW.room_id
                      AND booking.status <> 'cancelled'
                      AND booking.check_in < NEW.check_out
                      AND booking.check_out > NEW.check_in
                )
                BEGIN
                    SELECT RAISE(ABORT, 'Overlapping hotel booking');
                END;
            """)


def remove_triggers(apps, schema_editor):
    cursor = schema_editor.connection.cursor()

    cursor.execute("DROP TRIGGER IF EXISTS hotel_booking_no_overlap_insert;")
    cursor.execute("DROP TRIGGER IF EXISTS hotel_booking_no_overlap_update;")

    if schema_editor.connection.vendor == "postgresql":
        cursor.execute(
            "DROP FUNCTION IF EXISTS hotel_booking_check_overlap();"
        )


class Migration(migrations.Migration):

    dependencies = [
        ("hotel", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(
            create_triggers,
            reverse_code=remove_triggers,
        ),
    ]
