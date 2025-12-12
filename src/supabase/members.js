import { supabase } from "../supabaseClient";

// 1. Search for a user by email
export async function searchUser(email) {
  const { data, error } = await supabase.rpc('search_users_by_email', { 
    search_email: email 
  });
  return { data, error };
}

// 2. Add a user to the project
export async function addMember(projectId, userId) {
  const { data, error } = await supabase
    .from('project_members')
    .insert([{ project_id: projectId, user_id: userId }])
    .select();
  return { data, error };
}

// 3. 🚨 UPDATED: Get Owner + Members
export async function getProjectMembers(projectId) {
  // A. Get the Project Owner's ID
  const { data: project } = await supabase
    .from('projects')
    .select('user_id')
    .eq('id', projectId)
    .single();

  if (!project) return [];

  // B. Get the Members' IDs
  const { data: memberRows } = await supabase
    .from('project_members')
    .select('user_id')
    .eq('project_id', projectId);

  const memberIds = memberRows ? memberRows.map(r => r.user_id) : [];

  // C. Combine IDs (Owner + Members) ensuring no duplicates
  const allIds = [...new Set([project.user_id, ...memberIds])];

  // D. Fetch Profile Details for EVERYONE
  const { data: users, error } = await supabase
    .from('users')
    .select('id, email, first_name, last_name')
    .in('id', allIds);

  if (error) return [];

  // E. Format and SORT (Owner always on top)
  const team = users.map(u => ({
    id: u.id,
    email: u.email,
    name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email,
    initials: (u.first_name?.[0] || u.email?.[0] || '?').toUpperCase(),
    isOwner: u.id === project.user_id // 🚨 Flag the owner
  }));

  // Sort: Owner first, then others
  return team.sort((a, b) => (a.isOwner ? -1 : 1));
}

// 4. Remove a member
export async function removeMember(projectId, userId) {
  const { error } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', userId);
      
  return { error };
}