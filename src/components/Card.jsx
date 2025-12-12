import React, { useState } from 'react';
import { updateCardDetails, deleteCard } from '../supabase/board';

export default function Card({ card, refreshBoard, projectMembers }) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [title, setTitle] = useState(card.content);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [description, setDescription] = useState(card.description || "");
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignee, setAssignee] = useState(card.assignee || "");
  
  // 🚨 NEW: State for the delete popup
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const saveTitle = async () => {
    setIsEditingTitle(false);
    if (title !== card.content) {
      await updateCardDetails(card.id, { content: title });
      refreshBoard();
    }
  };

  const saveDescription = async () => {
    setIsEditingDesc(false);
    if (description !== card.description) {
      await updateCardDetails(card.id, { description });
      refreshBoard();
    }
  };

  const saveAssignee = async (newAssignee) => {
    setAssignee(newAssignee); 
    setIsAssigning(false);    
    await updateCardDetails(card.id, { assignee: newAssignee });
    refreshBoard();
  };

  // 🚨 UPDATED: Instead of window.confirm, just open our modal
  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    await deleteCard(card.id);
    refreshBoard();
  };

  const getFormattedDate = () => {
    if (!card.moved_at) return "Just now";
    return new Date(card.moved_at).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: true
    });
  };

  return (
    <>
      <div 
        className="card-box" 
        title={`Last update: ${getFormattedDate()}`}
        style={{ zIndex: isAssigning ? 100 : 1, position: 'relative' }}
      >
        <div className="card-top-row">
          <div className="card-meta">
            {isEditingTitle ? (
              <input
                autoFocus
                className="title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => e.key === 'Enter' && saveTitle()}
              />
            ) : (
              <span className="card-title-text" onClick={() => setIsEditingTitle(true)}>
                {title}
              </span>
            )}
          </div>

          <div className="assignee-wrapper">
            <div 
              onClick={() => setIsAssigning(!isAssigning)}
              className="assignee-avatar"
              title={assignee ? `Assigned to: ${assignee}` : "Assign Member"}
              style={assignee ? { backgroundColor: '#0077B6', color: 'white', border: 'none' } : {}}
            >
              {assignee ? assignee.charAt(0).toUpperCase() : "+"}
            </div>

            {isAssigning && (
              <div className="assign-dropdown">
                 <div className="assign-label">Assign to:</div>
                 <div className="dropdown-list">
                   {projectMembers && projectMembers.length > 0 ? (
                     projectMembers.map(m => (
                       <div 
                        key={m.id}
                        className="dropdown-item" 
                        onClick={() => saveAssignee(m.name)}
                       >
                         <div className="dropdown-avatar">{m.initials}</div>
                         <span className="dropdown-name">{m.name}</span>
                       </div>
                     ))
                   ) : (
                     <div style={{ padding: '8px', fontSize: '11px', color: '#999', fontStyle: 'italic' }}>
                       No team members found.
                     </div>
                   )}
                 </div>
                 {assignee && (
                   <div className="unassign-option" onClick={() => saveAssignee(null)}>Unassign</div>
                 )}
              </div>
            )}
          </div>
        </div>

        <div className="card-body">
          {isEditingDesc ? (
            <textarea
              autoFocus
              className="desc-input"
              placeholder="Add a description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={saveDescription}
            />
          ) : (
            <p 
              className={`desc-text ${!description ? 'placeholder' : ''}`}
              onClick={() => setIsEditingDesc(true)}
            >
              {description || "Click to add description..."}
            </p>
          )}
        </div>

        <div className="card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '10px', color: '#ccc' }}>{getFormattedDate()}</span>
          <button className="delete-btn" onClick={handleDeleteClick} title="Delete">🗑️</button>
        </div>
      </div>

      {/* 🚨 CUSTOM DELETE CONFIRMATION MODAL */}
      {showDeleteModal && (
        <div className="confirm-overlay" onClick={() => setShowDeleteModal(false)}>
          <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Task?</h3>
            <p>Are you sure you want to delete <strong>"{title}"</strong>?</p>
            <div className="confirm-actions">
              <button className="cancel-btn" onClick={() => setShowDeleteModal(false)}>Cancel</button>
              <button className="confirm-delete-btn" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}