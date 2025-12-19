import { useOutletContext } from 'react-router-dom';

export const useCity = () => {
  const context = useOutletContext();
  return context?.selectedCity || 'Mumbai';
};

