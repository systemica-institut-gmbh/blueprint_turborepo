## Data Retention Policy Middleware

Data Retention Policy Middleware in our ecosystem allows us to attach a soft
deletion and automated data retention policy to any Mongoose schema. Once
applied, the plugin schedules retention email notifications and ultimately
performs permanent deletion (code define cascade supported) after the configured
retention period.In our ecosystem Data Deletion Process involves in two phases.

1. **Soft Delete** :
   - **Trigger** : Initiated from the `blueprint application backend api` level
     using the `softDelete()` method.
   - **usage example** :

   ```
   // find the user
   const user = await User.findById(_id);

   // delete the user using softDelete method.
   await user.softDelete();
   ```

   - **Behavior** : During this period,data remains in the trash for a specific
     period of time and
     - user's will receive schedule customizable retention emails (e.g., 30, 14,
       7, 3, 0 days before deletion).
     - Automatically delete data after the retention period.
     - We can Override email templates for different models.
     - Retention Policy can be Apply to any schema: User, Ticket, Invoice, etc.

   - **Recovery** : Users can restore their account or specific data (e.g.
     ticket or invoice) if they want via
     - Recovering through the dashboard.
     - Contacting customer support.

2. **Hard Delete** :
   - **Trigger** :
     - Automatic after the retention period ends.or
     - we can perform hard deletion using mongoose built in delete method just
       like the below example

   ```
    // find the user
    const user = await User.findById(_id);

    // delete the user using mongoose built in method.
    await user.delete()
   ```

- **Effect** : Permanent data deletion with no backup.

### How it Works

- Plugin Attachment: Applied to any schema via
  `applyDataRetentionPlugin(schema, options)`.
- Soft Deletion Trigger: When `.softDelete()`is called on a document:
  - Marks `isArchived = true`
  - Sets `archivedAt` and calculates `expireAt` based on `retentionDays`

- Initiates Retention Process:
  - Schedules retention emails at defined intervals
  - Each email includes dynamic content (e.g., days remaining,template message)
  - Schedules a final deletion job (optionally with cascade support)

- Cascade Deletion: When final deletion time hits, related data (e.g., tickets,
  invoices) can be removed via a model-specific function.

## Example: Overriding Email Templates

```
const retentionEmailOverrides = {
  "30": {
    subject: "This record is scheduled for deletion in 30 days",
    templateName: "retention-warning",
    data: { supportEmail: "blueprint@gmail.com" }
  },
  "0": {
    subject: "This record will schedule for deletion in today",
    data: { supportEmail: "blueprint@gmail.com" }
  }
};

mongooseSchema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  notificationSchedule: [30, 14, 7, 3, 0],
  emailTemplates: retentionEmailOverrides,
  getRecipientInfo: async (doc) => ({ email: doc.email, name: doc.name }),
});
```

## Usage Example of the Entire data retention middleware

```
applyDataRetentionPlugin(mongooseSchema, {
  retentionDays: 30,
  emailSchedule: [
    {
      day: 0,
      subject: "You've deleted your account",
      templateName: "deletion-day-0",
    },
    {
      day: 7,
      subject: "Reminder: Account deletion in 23 days",
      templateName: "deletion-day-7",
    },
  ],
  getRecipientInfo: async (doc) => ({
    email: doc.email,
    name: doc.name,
  }),
  cascadeDelete: async (userDoc) => {
    console.log(`Performing cascade deletion for the  document ${docId}`);
  }
});
```

## File Retention Policy

The data retention policy also ensures that any associated files (e.g., ticket
attachments) are securely deleted during the hard delete phase.This file
deletion is not implemented yet!We will consider it later.
