import React from 'react';
import { Droppable, Draggable } from '@hello-pangea/dnd';

// A row of the score input that can be picked up by its grip and dropped onto another row, so a
// bowler or a team moves across in one go instead of being retyped
export default function SwapRow({ row, children }) {
  return (
    <Droppable droppableId={row}>
      {(droppable) => (
        <div ref={droppable.innerRef} {...droppable.droppableProps}>
          <Draggable draggableId={row} index={0}>
            {(draggable) => children({
              setRef: draggable.innerRef,
              dragProps: draggable.draggableProps,
              handleProps: draggable.dragHandleProps
            })}
          </Draggable>
          {droppable.placeholder}
        </div>
      )}
    </Droppable>
  );
}
