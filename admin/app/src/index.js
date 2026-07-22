/**
 * Drivo Admin App Entry Point
 *
 * Mounts the React application into the #drivo-admin-app div
 * that is rendered by Drivo_Admin::render_app() in PHP.
 */
import { createRoot } from '@wordpress/element';
import './tailwind.css';
import './style.scss';
import App from './App';

const container = document.getElementById('drivo-admin-app');

if (container) {
	createRoot(container).render(<App />);
}
