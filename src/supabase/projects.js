import { supabase } from "../supabaseClient"; 

export async function getProjects(userId) {
  // 1. Fetch projects I OWN
  const { data: owned, error: err1 } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId);

  if (err1) {
    console.error("Error fetching owned projects:", err1);
    return { data: [], error: err1 };
  }

  // 2. Fetch projects SHARED with me
  // We look at the 'project_members' table and ask for the project details linked to it
  const { data: sharedData, error: err2 } = await supabase
    .from("project_members")
    .select("projects(*)") // 🚨 Nested Fetch: Get the actual project data
    .eq("user_id", userId);

  if (err2) {
    console.error("Error fetching shared projects:", err2);
    // Don't crash if shared fails, just return owned
    return { data: owned, error: null };
  }

  // 3. Flatten the structure
  // sharedData comes back like: [{ projects: {id: 1, name: "A"} }, ...]
  // We need to extract just the inner project object.
  const shared = sharedData.map(item => item.projects).filter(p => p !== null);

  // 4. Combine them (Owned + Shared)
  const allProjects = [...owned, ...shared];

  return { data: allProjects, error: null };
}

export async function createProject(name, userId) {
  return await supabase
    .from("projects")
    .insert([{ name, user_id: userId }])
    .select();
}

export async function updateProjectName(projectId, newName) {
  const { error } = await supabase
    .from("projects")
    .update({ name: newName })
    .eq("id", projectId);
  return { error };
}

export async function deleteProject(projectId) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', projectId);
    
  return { error };
}