import React, { useEffect, useState } from "react";
import { getProjects, createProject, deleteProject } from "../supabase/projects";

export default function Projects({ user, onSelectProject }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // State to track which project we want to delete
  const [projectToDelete, setProjectToDelete] = useState(null);

  useEffect(() => {
    if (user) loadProjects();
  }, [user]);

  async function loadProjects() {
    setLoading(true);
    const { data } = await getProjects(user.id);
    setProjects(data || []);
    setLoading(false);
  }

  // 🚨 UPDATED: Auto-creates AND opens the board immediately
  const handleCreate = async () => {
    // 1. Calculate the next name
    const untitledProjects = projects.filter(p => p.name.startsWith("Untitled Board"));
    
    let nextNum = 1;
    if (untitledProjects.length > 0) {
      const nums = untitledProjects.map(p => {
        const parts = p.name.split(" ");
        return parseInt(parts[parts.length - 1]) || 0;
      });
      nextNum = Math.max(...nums) + 1;
    }

    const newName = `Untitled Board ${nextNum}`;

    // 2. Create the project
    const { data } = await createProject(newName, user.id);
    
    // 3. 🚨 KEY CHANGE: If successful, open it immediately!
    if (data && data.length > 0) {
      onSelectProject(data[0]); 
    }
  };

  const confirmDelete = (e, project) => {
    e.stopPropagation(); 
    setProjectToDelete(project);
  };

  const executeDelete = async () => {
    if (!projectToDelete) return;
    
    await deleteProject(projectToDelete.id);
    loadProjects();
    setProjectToDelete(null); 
  };

  const getProjectColor = (id) => {
    const colors = ['#D90429', '#FCA311', '#2A9D8F', '#0077B6', '#8D99AE', '#EF476F', '#118AB2'];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: 'calc(100vh - 64px)',
        width: '100%',
        fontSize: '1.2rem',
        color: '#6b7280',
        fontWeight: '500'
      }}>
        Loading projects...
      </div>
    );
  }

  return (
    <>
      <div className="projects-container">
        <div className="projects-title-section">
          <h1>Your Projects</h1>
          <p>Select a project to view its Kanban board</p>
        </div>

        <div className="projects-grid">
          {projects.map((project) => {
            const color = getProjectColor(project.id);
            
            return (
              <div 
                key={project.id} 
                className="project-card"
                onClick={() => onSelectProject(project)}
                style={{ borderTop: `6px solid ${color}` }}
              >
                <div>
                  <h3>{project.name}</h3>
                  <span className="open-text" style={{ color: color }}>Open Board &rarr;</span>
                </div>

                <button 
                  className="project-delete-btn"
                  onClick={(e) => confirmDelete(e, project)}
                  title="Delete Project"
                >
                  🗑️
                </button>
              </div>
            );
          })}

          <button onClick={handleCreate} className="project-card create-new-card">
            <span className="plus-icon">+</span>
            <h3>Create New Board</h3>
          </button>
        </div>
      </div>

      {projectToDelete && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <h3>Delete Project?</h3>
            <p>
              Are you sure you want to delete <strong>{projectToDelete.name}</strong>? 
              <br/>
              <span style={{ fontSize: '0.8rem', color: '#ef4444' }}>
                (This will delete all tasks inside it!)
              </span>
            </p>
            <div className="confirm-actions">
              <button className="cancel-btn" onClick={() => setProjectToDelete(null)}>Cancel</button>
              <button className="confirm-delete-btn" onClick={executeDelete}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}