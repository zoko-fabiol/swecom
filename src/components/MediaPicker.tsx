import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Image as ImageIcon, X } from 'lucide-react';
import { db } from '../lib/firebase';

export default function MediaPicker({
  onSelect,
  label = 'Choisir depuis la médiathèque',
}: {
  onSelect: (url: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (!open || !db) return;
    return onSnapshot(query(collection(db, 'mediaAssets'), orderBy('createdAt', 'desc')), (s) =>
      setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
  }, [open]);

  return (
    <>
      <button type="button" className="media-pick-btn" onClick={() => setOpen(true)}>
        <ImageIcon size={14} /> {label}
      </button>
      {open && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Sélectionner un média">
          <div className="modal-panel">
            <div className="modal-header">
              <div>
                <h3>Médiathèque Cloudinary</h3>
                <p>Cliquez sur une image pour insérer son URL.</p>
              </div>
              <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setOpen(false)}>
                <X size={18} />
              </button>
            </div>
            {items.length === 0 ? (
              <p className="empty-state">
                Aucun média enregistré. Téléversez d’abord une image dans l’onglet Médiathèque.
              </p>
            ) : (
              <div className="media-picker-grid">
                {items.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className="media-picker-item"
                    onClick={() => {
                      onSelect(item.url);
                      setOpen(false);
                    }}
                  >
                    <img src={item.url} alt={item.originalFilename || 'Média SWEcom'} loading="lazy" />
                    <span>{item.originalFilename || item.publicId}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
