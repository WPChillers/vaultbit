/**
 * VaultBit File Browser Block — Entry Point
 *
 * Registers the block with WordPress using metadata from block.json.
 */

import { registerBlockType } from '@wordpress/blocks';

import metadata from '../block.json';
import Edit from './edit';
import save from './save';

import './editor.scss';

registerBlockType(metadata.name, {
	edit: Edit,
	save,
});
