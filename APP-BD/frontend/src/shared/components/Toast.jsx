import NavIcon from './NavIcon.jsx';

export default function Toast({ toast }) {
  if (!toast) return null;
  const isError = toast.type === 'error';
  return (
    <div className={`toast-banner ${isError ? 'error' : ''}`} role="status">
      <NavIcon name={isError ? 'alert' : 'check'} size={18} />
      <span>{toast.message}</span>
    </div>
  );
}
