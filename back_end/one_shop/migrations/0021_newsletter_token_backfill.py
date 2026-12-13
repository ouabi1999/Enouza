
import uuid

from django.db import migrations, models


def generate_unsubscribe_tokens(apps, schema_editor):
    Newsletter = apps.get_model("one_shop", "Newsletter")

    subscribers = Newsletter.objects.filter(
        unsubscribe_token__isnull=True
    )

    for subscriber in subscribers.iterator():
        subscriber.unsubscribe_token = uuid.uuid4()
        subscriber.save(update_fields=["unsubscribe_token"])


class Migration(migrations.Migration):

    dependencies = [
        ("one_shop", "0020_alter_emailcampaign_created_at_and_more"),
    ]

    operations = [
        # First, give every existing subscriber a unique token.
        migrations.RunPython(
            generate_unsubscribe_tokens,
            migrations.RunPython.noop,
        ),

        # Then enforce uniqueness and generate tokens for new subscribers.
        migrations.AlterField(
            model_name="newsletter",
            name="unsubscribe_token",
            field=models.UUIDField(
                default=uuid.uuid4,
                unique=True,
                editable=False,
            ),
        ),
    ]
