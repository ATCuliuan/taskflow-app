import React, { useState, useEffect } from "react";
import { supabase } from "./supabaseClient"; 
import { signOut, signInWithGoogle, syncUserProfile } from "./auth"; 
import KanbanBoard from "./components/KanbanBoard"; 
import Projects from "./pages/Projects"; 
import Header from "./components/Header"; 
import { updateProjectName } from "./supabase/projects"; 
import { getProjectMembers } from "./supabase/members";
import { checkAndSendReminders } from "./reminderSystem"; 

// Assets
import GoogleLogo from './assets/google.svg'; 
import LoginLogo from './assets/logo_login.svg'; 
import TupLogo from './assets/tup_logo.svg';
// 🚨 1. IMPORT NEW ILLUSTRATION
import Illustration from './assets/illustration.svg';

export default function App() {
  const [user, setUser] = useState(null); 
  const [view, setView] = useState("loading");
  const [activeProject, setActiveProject] = useState(null);
  const [members, setMembers] = useState([]);

  // ... (Keep all existing useEffects and handlers unchanged) ...
  // ... (Copy/Paste lines 23-108 from your previous file here) ...
  
  // (I am omitting the middle logic to save space, but DO NOT DELETE IT in your file!)
  useEffect(() => {
    const savedProject = localStorage.getItem("taskflow_active_project");
    if (savedProject) {
      try {
        const parsed = JSON.parse(savedProject);
        setActiveProject(parsed);
        setView("kanban"); 
        getProjectMembers(parsed.id).then(setMembers);
      } catch (e) {
        console.error("Failed to restore project", e);
        localStorage.removeItem("taskflow_active_project");
      }
    }
  }, []);

  const refreshMembers = async () => {
    if (activeProject) {
      const team = await getProjectMembers(activeProject.id);
      setMembers(team);
    }
  };

  const handleAuthSession = async (auth_user) => {
    setUser(auth_user);
    const profile = await syncUserProfile(); 
    if (profile) {
      setView(prev => prev === "kanban" ? "kanban" : "projects"); 
    } else {
      await signOut(); 
      setView("login");
    }
  };

  const handleSelectProject = async (project) => {
    setActiveProject(project);
    localStorage.setItem("taskflow_active_project", JSON.stringify(project));
    const team = await getProjectMembers(project.id);
    setMembers(team);
    setView("kanban");
    checkAndSendReminders(project, team);
  };

  const handleClearProject = () => {
    setActiveProject(null);
    localStorage.removeItem("taskflow_active_project");
    setView("projects");
  };

  const handleProjectRename = async (newName) => {
    if (!activeProject) return;
    const updatedProject = { ...activeProject, name: newName };
    setActiveProject(updatedProject);
    localStorage.setItem("taskflow_active_project", JSON.stringify(updatedProject)); 
    await updateProjectName(activeProject.id, newName);
  };

  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getSession();
      if (data?.session) {
        await handleAuthSession(data.session.user);
      } else {
        setView("login");
      }
    }
    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        if (!user) handleAuthSession(session.user);
      } else {
        setUser(null);
        setView("login");
        setActiveProject(null);
        localStorage.removeItem("taskflow_active_project");
      }
    });

    return () => {
      if (listener && listener.subscription) listener.subscription.unsubscribe();
    };
  }, []);

  if (view === "loading") {
    return (
      <div style={{
        display: 'flex', justifyContent: 'center', alignItems: 'center',
        height: '100vh', width: '100%', fontSize: '1.2rem', color: '#6b7280'
      }}>
        Loading...
      </div>
    );
  }

  // 🚨 UPDATED LOGIN SCREEN
  if (view === "login") {
    return (
      <div className="auth-screen app-background">
        <div className="login-box"> 
          
          {/* LEFT COLUMN */}
          <div className="auth-intro-column">
             <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
              <img 
                src={LoginLogo} 
                alt="TaskFlow Logo" 
                // 🚨 2. MADE LOGO 2X LARGER (160px)
                style={{ height: '160px', width: 'auto', objectFit: 'contain' }} 
              />
            </div>
            <h1 className="text-5xl font-bold mb-6">Manage Your Tasks</h1>
            <p className="text-lg opacity-80 max-w-sm mb-8">Organize your projects, boost your productivity, and achieve flow state.</p>
            
            {/* 🚨 3. ADDED ILLUSTRATION WITH HOVER CLASS */}
            <img 
              src={Illustration} 
              alt="Collaboration Illustration" 
              className="intro-illustration"
            />
          </div>

          {/* RIGHT COLUMN */}
          <div className="auth-form-column">
            <div className="auth-form-wrapper" style={{ position: 'relative', width: '100%' }}>
              
              {/* 🚨 4. MOVED TUP LOGO WAY UP TO THE EDGE */}
              <img 
                src={TupLogo} 
                alt="TUP Logo" 
                style={{ 
                  height: '80px', 
                  width: 'auto', 
                  marginBottom: '10rem', 
                  marginTop: '-200px' // Pulls it up towards the top edge
                }} 
              />

              <h2 className="text-4xl font-bold" style={{ color: 'var(--text-dark)' }}>Welcome to TaskFlow</h2>
              <p className="text-soft mb-8" style={{ color: 'var(--text-soft)' }}>Start making your kanban board.</p>
              <button onClick={signInWithGoogle} className="google-button mt-4">
                <img src={GoogleLogo} className="w-5 h-5" alt="google" />
                Continue with Google
              </button>
              <p className="text-soft mb-8" style={{ color: 'var(--text-soft)' }}>Sign in securely using Google</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen app-background">
      <Header 
        user={user} 
        signOut={signOut} 
        activeProject={activeProject}
        clearActiveProject={handleClearProject} 
        onUpdateProjectName={handleProjectRename}
        members={members}           
        onMemberAdded={refreshMembers} 
      />

      <main className="flex-grow">
        {view === "projects" && !activeProject && (
             <Projects user={user} onSelectProject={handleSelectProject} />
        )}

        {view === "kanban" && activeProject && (
            <KanbanBoard user={user} project={activeProject} members={members} />
        )}
      </main>
    </div>
  );
}