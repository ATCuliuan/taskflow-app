import { supabase } from "./supabaseClient";

export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      queryParams: {
        hd: 'tup.edu.ph',
        prompt: 'select_account'
      },
      redirectTo: window.location.origin
    },
  });
  if (error) throw error;
  return data;
};

export const syncUserProfile = async () => {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError || !session) return null;

  const { user } = session;
  const { email } = user;
  const { full_name } = user.user_metadata;

  const nameParts = full_name ? full_name.split(' ') : ['Student', ''];
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(' ');

  try {
    const { data, error } = await supabase
      .from('users')
      .upsert(
        {
          id: user.id, // 🚨 CRITICAL FIX: Explicitly pass the ID
          google_id: user.id,
          email: email,
          first_name: firstName,
          last_name: lastName,
          role: 'student'
        },
        { onConflict: 'email' }
      )
      .select()
      .single();

    if (error) {
      console.error("Supabase Upsert Error:", error); // Check console if this fails
      throw error;
    }
    return data;

  } catch (error) {
    console.error("SyncUserProfile Failed:", error.message);
    return null;
  }
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) console.error("Error signing out:", error);
  return { success: !error };
};