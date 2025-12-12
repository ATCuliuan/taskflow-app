import { supabase } from "./supabaseClient";
import { sendReminderEmail } from "./emailService";

export async function checkAndSendReminders(project, members) {
  if (!project || !members || members.length === 0) return;

  // 1. Check if 24 hours have passed since last reminder
  const now = new Date();
  const lastSent = project.last_reminder_sent ? new Date(project.last_reminder_sent) : null;
  
  // If sent less than 24 hours ago, STOP.
  if (lastSent && (now - lastSent) < 24 * 60 * 60 * 1000) {
    console.log("⏳ Reminders already sent today.");
    return;
  }

  console.log("🚀 Starting Daily Reminder Check...");

  // 2. Fetch all cards that are NOT "Done"
  // We assume the column named "Done" is safe. We want everything else.
  const { data: allCards } = await supabase
    .from('cards')
    .select('content, assignee, columns(title)')
    .eq('project_id', project.id);

  if (!allCards || allCards.length === 0) return;

  // Filter only pending work (Not in "Done" column)
  const pendingCards = allCards.filter(c => c.columns.title.toLowerCase() !== 'done');

  // 3. Group tasks by Assignee
  const tasksByUser = {};

  pendingCards.forEach(card => {
    if (card.assignee) {
      if (!tasksByUser[card.assignee]) tasksByUser[card.assignee] = [];
      tasksByUser[card.assignee].push(card.content);
    }
  });

  // 4. Send Emails
  for (const [assigneeName, tasks] of Object.entries(tasksByUser)) {
    // Find the member's email by matching their name
    const member = members.find(m => m.name === assigneeName);

    if (member && member.email) {
      // Format the list: "1. Task A \n 2. Task B"
      const formattedList = tasks.map((t, i) => `${i + 1}. ${t}`).join('\n');
      
      await sendReminderEmail(
        member.email,
        member.name,
        project.name,
        formattedList
      );
    }
  }

  // 5. Update the Database so we don't send again for 24 hours
  await supabase
    .from('projects')
    .update({ last_reminder_sent: new Date().toISOString() })
    .eq('id', project.id);

  console.log("✅ All reminders sent and timestamp updated.");
}