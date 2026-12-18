import { router } from 'expo-router';

// Goes to the screen the person came from (Browse or Today). Falls back to Today when there is no history, for example after a page reload.
export const goBackOrToday = () => (router.canGoBack() ? router.back() : router.replace('/'));
