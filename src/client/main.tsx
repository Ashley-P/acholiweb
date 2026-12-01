import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './theme.css';
import './styles.css';
import './support.css';
import './overview.css';
import './editorial.css';
import './visitor.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
