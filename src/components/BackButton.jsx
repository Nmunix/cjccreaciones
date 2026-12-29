import { useLocation, useNavigate } from 'react-router';

export default function BackButton({ children = 'Volver atrás', className, fallbackTo = '/' }) {
  const location = useLocation();
  const navigate = useNavigate();

  function handleBack() {
    if (location.key !== 'default') {
      navigate(-1);
      return;
    }
    navigate(fallbackTo);
  }

  return (
    <button type="button" onClick={handleBack} className={className}>
      {children}
    </button>
  );
}
