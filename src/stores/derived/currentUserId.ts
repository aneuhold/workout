import { derived } from 'svelte/store';
import { currentUser } from '../local/currentUser/currentUser.ts';

export const currentUserId = derived(currentUser, ($currentUser) => $currentUser.userId);
