import emailjs from '@emailjs/browser';

// 🚨 KEYS (Double Check in EmailJS Dashboard > Account > General)
const SERVICE_ID = 'service_k6jnf4n';       
const PUBLIC_KEY = 'fY92Bd3fp5gCTBZ68';     

// 🚨 TEMPLATE IDs
// I am using the SAME ID for both for now to prevent the 400 error.
// If you create a specific "Daily Reminder" template later, put its ID here.
const INVITE_TEMPLATE_ID = 'template_oqljq78'; 
const REMINDER_TEMPLATE_ID = 'template_l2leumr'; 

export const sendInviteEmail = async (toEmail, toName, projectName, inviterName) => {
  const params = {
    to_email: toEmail,
    to_name: toName,
    name: toName, // Just in case your template uses {{name}}
    project_name: projectName,
    inviter_name: inviterName,
    app_link: window.location.origin
  };

  console.log("🚀 Sending Invite to:", toEmail);

  try {
    // 🚨 FIX: Pass PUBLIC_KEY as the 4th argument to be safe
    const response = await emailjs.send(SERVICE_ID, INVITE_TEMPLATE_ID, params, PUBLIC_KEY);
    console.log("✅ Invite sent!", response.status, response.text);
    return true;
  } catch (error) {
    console.error("❌ Failed to send invite:", error);
    return false;
  }
};

export const sendReminderEmail = async (toEmail, toName, projectName, taskList) => {
  const params = {
    to_email: toEmail,
    to_name: toName,
    name: toName,
    project_name: projectName,
    task_list: taskList, 
    app_link: window.location.origin
  };

  console.log("🚀 Sending Reminder to:", toEmail);

  try {
    // 🚨 FIX: Pass PUBLIC_KEY as the 4th argument
    const response = await emailjs.send(SERVICE_ID, REMINDER_TEMPLATE_ID, params, PUBLIC_KEY);
    console.log("✅ Reminder sent!", response.status, response.text);
    return true;
  } catch (error) {
    console.error("❌ Failed to send reminder:", error);
    return false;
  }
};