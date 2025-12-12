import React, { useState, useEffect } from 'react';
import { searchUser, addMember, removeMember } from '../supabase/members';
import { sendInviteEmail } from '../emailService';
import MainLogo from '../assets/logo_main.svg'; 

export default function Header({ user, signOut, activeProject, clearActiveProject, onUpdateProjectName, members, onMemberAdded }) {
  const avatarUrl = user?.user_metadata?.avatar_url;
  const displayName = user?.user_metadata?.full_name || user?.email;

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [feedbackModal, setFeedbackModal] = useState(null); 

  useEffect(() => {
    if (activeProject) setTitle(activeProject.name);
  }, [activeProject]);

  const handleSaveTitle = () => {
    setIsEditing(false);
    if (title.trim() !== "" && title !== activeProject.name) {
      onUpdateProjectName(title);
    } else {
      setTitle(activeProject.name); 
    }
  };

  const handleAddMember = async () => {
    if (!emailInput) return;
    const { data: users } = await searchUser(emailInput);
    
    if (!users || users.length === 0) {
      setFeedbackModal({
        title: "User Not Found",
        message: "We couldn't find a user with that email. Make sure they have logged into TaskFlow at least once!",
        type: "error"
      });
      return;
    }

    const newUser = users[0];
    const { error } = await addMember(activeProject.id, newUser.id);
    
    if (error) {
      setFeedbackModal({
        title: "Member Exists",
        message: "This user is already a member of this project.",
        type: "error"
      });
    } else {
      const newUserName = newUser.first_name || newUser.email;
      const myName = user.user_metadata.full_name || user.email;

      const emailSent = await sendInviteEmail(newUser.email, newUserName, activeProject.name, myName);

      if (emailSent) {
        setFeedbackModal({
          title: "Success!",
          message: `Added ${newUserName} to the team and sent them an invite email.`,
          type: "success"
        });
      } else {
        setFeedbackModal({
          title: "Added (Email Failed)",
          message: `Added ${newUserName}, but the email invite failed to send.`,
          type: "warning"
        });
      }
      
      setEmailInput("");
      if (onMemberAdded) onMemberAdded(); 
    }
  };

  const confirmRemove = (member) => {
    setMemberToRemove(member);
  };

  const executeRemove = async () => {
    if (!memberToRemove) return;
    await removeMember(activeProject.id, memberToRemove.id);
    if (onMemberAdded) onMemberAdded();
    setMemberToRemove(null); 
  };

  return (
    <>
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <img src={MainLogo} alt="TaskFlow" className="header-logo" />
            
            {activeProject && (
              <div className="project-info">
                <div className="divider"></div>
                {isEditing ? (
                  <input 
                    autoFocus
                    type="text" 
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleSaveTitle}
                    onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                    className="project-title-input"
                  />
                ) : (
                  <h2 className="project-title editable" onClick={() => setIsEditing(true)}>{title} <span className="edit-icon">✎</span></h2>
                )}
                
                <div className="team-section">
                  {members && members.map((m) => (
                    <div 
                      key={m.id} 
                      className="header-member-avatar" 
                      title={`${m.name} ${m.isOwner ? '(Owner)' : ''}`}
                      onClick={() => setShowTeamModal(true)}
                      style={m.isOwner ? { border: '2px solid #FFD700', zIndex: 10 } : {}}
                    >
                      {m.initials}
                    </div>
                  ))}
                  <button onClick={() => setShowTeamModal(true)} className="add-member-btn-header">+</button>
                </div>
              </div>
            )}
          </div>

          <div className="header-right">
            {activeProject && <button onClick={clearActiveProject} className="back-btn"><span>←</span> All Projects</button>}
            <div className="profile-section">
              <div className="avatar-container">
                 {avatarUrl ? <img src={avatarUrl} alt="Profile" className="user-avatar-img" /> : <div className="user-avatar-fallback">{user?.email?.charAt(0).toUpperCase()}</div>}
                 <div className="dropdown-menu"><button onClick={signOut} className="signout-btn">Sign out</button></div>
              </div>
              <span className="user-name">{displayName}</span>
            </div>
          </div>
        </div>
      </header>

      {/* TEAM MODAL */}
      {showTeamModal && (
        <div className="modal-overlay" onClick={() => setShowTeamModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Manage Team</h3>
              <button className="close-btn" onClick={() => setShowTeamModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="add-member-row">
                <input 
                  type="email" 
                  placeholder="Enter email to add..." 
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
                />
                <button onClick={handleAddMember} disabled={!emailInput}>Add</button>
              </div>
              
              <div className="members-list">
                <h4>Team Members ({members?.length || 0})</h4>
                {members && members.length > 0 ? (
                  members.map(m => (
                    <div key={m.id} className="member-item">
                      <div className="member-info">
                        <div className="member-avatar">{m.initials}</div>
                        <div className="member-details">
                          <span className="member-name">{m.name} {m.isOwner && <span className="owner-badge">Owner</span>}</span>
                          <span className="member-email">{m.email}</span>
                        </div>
                      </div>
                      {!m.isOwner && m.email !== user.email && (
                        <button className="remove-member-btn" onClick={() => confirmRemove(m)}>Remove</button>
                      )}
                      {m.email === user.email && <span className="you-badge">(You)</span>}
                    </div>
                  ))
                ) : (
                  <p className="empty-text">No members found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REMOVE MEMBER CONFIRMATION */}
      {memberToRemove && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <h3>Remove Member?</h3>
            <p>Are you sure you want to remove <strong>{memberToRemove.name}</strong>?</p>
            <div className="confirm-actions">
              <button className="cancel-btn" onClick={() => setMemberToRemove(null)}>Cancel</button>
              <button className="confirm-delete-btn" onClick={executeRemove}>Yes, Remove</button>
            </div>
          </div>
        </div>
      )}

      {/* FEEDBACK POPUP */}
      {feedbackModal && (
        <div className="confirm-overlay" style={{ zIndex: 3000 }}>
          <div className="confirm-box">
            <h3 style={{ color: feedbackModal.type === 'error' ? '#ef4444' : (feedbackModal.type === 'warning' ? '#FCA311' : '#0077B6') }}>
              {feedbackModal.title}
            </h3>
            <p>{feedbackModal.message}</p>
            <button 
              className="confirm-delete-btn" 
              style={{ backgroundColor: '#0077B6', width: '100%' }}
              onClick={() => setFeedbackModal(null)}
            >
              Okay
            </button>
          </div>
        </div>
      )}

    </>
  );
}