import { supabase } from "../supabaseClient"; 

export async function fetchBoardData(projectId) {
  const { data: columns, error: colError } = await supabase
    .from('columns')
    .select('*')
    .eq('project_id', projectId)
    .order('order', { ascending: true });

  if (colError) return [];

  const { data: cards, error: cardError } = await supabase
    .from('cards')
    .select('*')
    .eq('project_id', projectId)
    .order('position', { ascending: true });

  if (cardError) return [];

  return (columns || []).map(col => ({
    ...col,
    cards: (cards || []).filter(c => c.column_id === col.id)
  }));
}

export async function createDefaultColumns(projectId) {
  const defaults = [
    { title: 'To Do', order: 1, project_id: projectId },
    { title: 'In Progress', order: 2, project_id: projectId },
    { title: 'Done', order: 3, project_id: projectId }
  ];
  
  const { data, error } = await supabase
    .from('columns')
    .upsert(defaults, { onConflict: 'project_id, title' }) 
    .select();
    
  return { data, error };
}

// 🚨 UPDATED: Save 'moved_at' when creating
export async function addCard(projectId, columnId, content, userId) {
  const { data: max } = await supabase
    .from('cards')
    .select('position')
    .eq('column_id', columnId)
    .order('position', { ascending: false })
    .limit(1);

  const newPos = (max && max.length > 0 ? max[0].position : 0) + 1;

  return await supabase.from('cards').insert([{
    content,
    column_id: columnId,
    project_id: projectId,
    user_id: userId,
    position: newPos,
    moved_at: new Date().toISOString() // 🕒 Timestamp
  }]).select();
}

// 🚨 UPDATED: Update 'moved_at' when dragging
export async function updateCardPosition(cardId, newColumnId, newPos) {
  return await supabase
    .from('cards')
    .update({ 
      column_id: newColumnId, 
      position: newPos,
      moved_at: new Date().toISOString() // 🕒 Update Timestamp
    })
    .eq('id', cardId);
}

export async function updateCardDetails(cardId, updates) {
  const { data, error } = await supabase
    .from('cards')
    .update(updates)
    .eq('id', cardId)
    .select();
  return { data, error };
}

export async function deleteCard(cardId) {
  const { error } = await supabase
    .from('cards')
    .delete()
    .eq('id', cardId);
  return { error };
}