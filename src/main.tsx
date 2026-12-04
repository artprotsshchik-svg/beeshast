import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {IconGalleryPage} from './components/GameIcons.tsx';
import './index.css';

const showIconGallery =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('icons') === '1';

createRoot(document.getElementById('root')!).render(
  showIconGallery ? <IconGalleryPage /> : <App />,
);
