import { useSyncExternalStore } from 'react';
import { getUndo, offerUndo, subscribeUndo } from './undoStore';
import '../styles/UndoToast.css';

export default function UndoToast() {
  const undo = useSyncExternalStore(subscribeUndo, getUndo);
  if (!undo) return null;
  return (
    <div className="undo-toast" role="status">
      <span>{undo.message}</span>
      <button
        type="button"
        onClick={() => {
          undo.run();
          offerUndo(null);
        }}
      >
        Undo
      </button>
    </div>
  );
}
