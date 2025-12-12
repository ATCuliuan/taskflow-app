import React, { useEffect, useState, useRef } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { fetchBoardData, createDefaultColumns, addCard, updateCardPosition } from "../supabase/board";
import { supabase } from "../supabaseClient";
import { getProjectMembers } from "../supabase/members";
import Card from "./Card";

export default function KanbanBoard({ user, project, members }) {
  const [columns, setColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const isKickedRef = useRef(false); // Prevents double alerting

  // Initial Load
  useEffect(() => {
    if (project?.id) loadBoard(true);
  }, [project?.id]);

  // 🚨 SECURITY: Heartbeat Check (Every 5 seconds)
  useEffect(() => {
    const checkAccess = async () => {
      if (isKickedRef.current || !project?.id) return;

      const latestTeam = await getProjectMembers(project.id);
      const amIStillMember = latestTeam.find(m => m.id === user.id);

      if (!amIStillMember) {
        isKickedRef.current = true;
        alert("You have been removed from this project.");
        localStorage.removeItem("taskflow_active_project");
        window.location.reload();
      }
    };

    // Run immediately, then every 5 seconds
    checkAccess(); 
    const interval = setInterval(checkAccess, 5000);

    return () => clearInterval(interval);
  }, [project.id, user.id]);

  async function loadBoard(isInitial = false) {
    try {
      let data = await fetchBoardData(project.id);
      if (data.length === 0) {
        await createDefaultColumns(project.id);
        data = await fetchBoardData(project.id);
      }
      setColumns(data);
    } catch (error) {
      console.error("Error loading board:", error);
    } finally {
      if (isInitial) setLoading(false);
    }
  }

  const getColumnColor = (title) => {
    const t = title.toLowerCase();
    if (t.includes('to do') || t.includes('todo')) return '#D90429';
    if (t.includes('progress')) return '#FCA311';
    if (t.includes('done')) return '#2A9D8F';
    return '#ccc';
  };

  async function handleAddCard(columnId, columnTitle) {
    // Optimistic Update
    const column = columns.find(c => c.id === columnId);
    const count = (column?.cards?.length || 0) + 1;
    const prefix = columnTitle.toLowerCase().replace(/\s+/g, '_'); 
    const autoName = `${prefix}_${count}`;

    const newCard = { 
      id: "temp-" + Date.now(), 
      content: autoName, 
      column_id: columnId,
      assignee: null,
      project_id: project.id
    };
    
    setColumns(prev => prev.map(col => 
      col.id === columnId ? { ...col, cards: [...(col.cards || []), newCard] } : col
    ));

    try {
      const { error } = await addCard(project.id, columnId, autoName, user.id);
      if (error) throw error;
      loadBoard(); // Sync ID
    } catch (error) {
      console.error("Add failed (Security Block):", error);
      alert("Action failed: You may have been removed from this project.");
      loadBoard(); // Revert UI
    }
  }

  const onDragEnd = async (result) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;

    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    // 1. Optimistic UI Update
    const newColumns = [...columns];
    const sourceCol = newColumns.find(c => String(c.id) === source.droppableId);
    const destCol = newColumns.find(c => String(c.id) === destination.droppableId);
    const [movedCard] = sourceCol.cards.splice(source.index, 1);
    
    movedCard.column_id = Number(destination.droppableId);
    destCol.cards.splice(destination.index, 0, movedCard);
    
    setColumns(newColumns); 

    // 2. Send to DB (With Error Catching)
    try {
      const { error } = await updateCardPosition(draggableId, destination.droppableId, destination.index);
      if (error) throw error;
      loadBoard(); 
    } catch (error) {
      console.error("Move failed (Security Block):", error);
      // 🚨 If DB rejects it (RLS), snap the board back to original state
      loadBoard(); 
    }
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
        Loading board...
      </div>
    );
  }

  return (
    <div className="kanban-board">
      <DragDropContext onDragEnd={onDragEnd}>
        {columns.map((column) => {
          const colColor = getColumnColor(column.title);
          
          return (
            <div key={column.id} className="kanban-column" style={{ borderTopColor: colColor }}>
              
              <div className="flex justify-between items-center mb-4">
                <h2 className="kanban-column-title">{column.title}</h2>
                <span 
                  className="task-count" 
                  style={{ backgroundColor: `${colColor}20`, color: colColor }}
                >
                  {column.cards?.length || 0}
                </span>
              </div>

              <Droppable droppableId={String(column.id)}>
                {(provided, snapshot) => (
                  <div
                    {...provided.droppableProps}
                    ref={provided.innerRef}
                    className={`kanban-cards ${snapshot.isDraggingOver ? "dragging-over" : ""}`}
                  >
                    {column.cards?.map((card, index) => (
                      <Draggable key={card.id} draggableId={String(card.id)} index={index}>
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                          >
                            <Card 
                              card={card} 
                              refreshBoard={() => loadBoard(false)} 
                              projectMembers={members}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              <button 
                onClick={() => handleAddCard(column.id, column.title)} 
                className="add-card-btn"
              >
                + Add Task
              </button>
            </div>
          );
        })}
      </DragDropContext>
    </div>
  );
}