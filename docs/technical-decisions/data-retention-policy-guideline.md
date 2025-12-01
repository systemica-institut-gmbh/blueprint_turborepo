## Data Retention Policy Plugin

The Data Retention Policy plugin attaches soft deletion and automated data
retention to any Mongoose schema. Once applied, it schedules retention email
notifications and, after the configured period, performs permanent deletion
(optional cascade supported). The deletion process occurs in two phases.

1. **Soft Delete** :
   - **Trigger** : Initiated from API/business logic using the document instance
     method `softDelete()` provided by the plugin.
   - **usage example** :

   ```
   // find the user
   const user = await User.findById(_id);

   // delete the user using softDelete method.
   await user.softDelete();
   ```

   - **Behavior** : During this period, data remains archived and:
     - Users will receive scheduled retention emails (e.g., 0, 7, 29 days before
       deletion).
     - Final deletion is scheduled when the retention period ends.
     - Email templates can be customized per day.
     - Can be applied to any schema: User, Ticket, Invoice, etc.

   - **Recovery** : Users can restore their account or specific data (e.g.
     ticket or invoice) if they want via
     - Recovering through the dashboard.
     - Contacting customer support.

2. **Hard Delete** :
   - **Trigger** :
     - Automatic after the retention period ends, or
     - Manually using Mongoose built-in deletion methods

   ```
    // find the user
    const user = await User.findById(_id);

    // delete the user using mongoose built in method.
    await user.delete()
   ```

- **Effect** : Permanent data deletion with no backup.

### How it Works

- Plugin Attachment: Apply via `applyDataRetentionPlugin(schema, options)`.
- Query Filter: Archived docs are excluded by default on `find`. Include them by
  passing `{ withArchive: true }` to the query options.
- Soft Deletion Trigger: When `.softDelete()` is called on a document:
  - Sets `isArchived = true`
  - Sets `archivedAt` and computes `deleteAt` from `retentionDays`
  - Calls `.initiateDataRetentionProcess()` to schedule notifications and final
    deletion

- Initiates Retention Process:
  - Schedules retention emails at configured `emailSchedules` days
  - Each email can use a template name and subject
  - Schedules a final deletion job (optionally with cascade support)

- Cascade Deletion: On final deletion, related data (e.g., auth details,
  profiles) can be removed via a provided `cascadeDelete(id)` function.

## Example: Configuring Email Schedules and Cascade

```
import { applyDataRetentionPlugin } from "@repo/mongodb";

mongooseSchema.plugin(applyDataRetentionPlugin, {
  retentionDays: 30,
  emailSchedules: [
    { day: 0, subject: "You've deleted your account", templateName: "deletionDay0" },
    { day: 7, subject: "Reminder: Account deletion in 23 days", templateName: "deletionDay7" },
    { day: 29, subject: "Final Notice: Account deletion tomorrow", templateName: "deletionDay29" },
  ],
  cascadeDelete: async (id) => {
    // Remove related documents for this id (e.g., UserDetails, sessions)
  },
});
```

## Usage Example (API Flow)

```
// Soft delete
const user = await User.findById(id);
await user.softDelete();

// Query excluding archived (default)
const active = await User.find({});

// Query including archived
const all = await User.find({}, null, { withArchive: true });
```

## File Retention Policy

If your model manages files (e.g., attachments), implement cleanup inside
`cascadeDelete(id)` using your file storage processors to ensure secure removal
during the hard delete phase. The plugin already synchronizes `status`/archival
metadata to related documents (e.g., `UserDetails`) via cascading hooks, so
implementations only need to focus on resource-specific cleanup.
