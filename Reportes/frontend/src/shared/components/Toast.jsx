export default function Toast({ message, type = 'success', onClose }) {
  if (!message) return null;
  return (
    <div
      className={`toast-banner ${type === 'error' ? 'error' : ''}`}
      role="status"
      onClick={onClose}
    >
      {message}
    </div>
  );
}
