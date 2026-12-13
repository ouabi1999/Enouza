
import uuid

from django.db import migrations, models


def generate_unsubscribe_tokens(apps, schema_editor):
    Newsletter = apps.get_model("one_shop", "Newsletter")
    database = schema_editor.connection.alias

    for subscriber in Newsletter.objects.using(database).all().iterator():
        token = uuid.uuid4()

        Newsletter.objects.using(database).filter(
            pk=subscriber.pk
        ).update(unsubscribe_token=token)


class Migration(migrations.Migration):

    dependencies = [
        ("one_shop", "0020_alter_emailcampaign_created_at_and_more"),
    ]

    operations = [
        migrations.RunPython(
            generate_unsubscribe_tokens,
            migrations.RunPython.noop,
        ),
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
