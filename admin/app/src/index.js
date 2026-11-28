/**
 * VaultBit Admin App Entry Point
 *
 * Mounts the React application into the #vaultbit-admin-app div
 * that is rendered by VaultBit_Admin::render_app() in PHP.
 */
import { createRoot } from '@wordpress/element';
import './tailwind.css';
import './style.scss';
import App from './App';

const container = document.getElementById('vaultbit-admin-app');

if (container) {
	createRoot(container).render(<App />);
}
