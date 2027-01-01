/* `beforeinstallprompt` fires once, early, usually before any page mounts, so it is
 * caught at module scope. An effect would regularly arrive after the event has gone. */
interface InstallPromptEvent extends Event {
    prompt: () => Promise<unknown>;
    userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        deferred = event as InstallPromptEvent;
    });
}

/** True when the page already runs as an installed app. */
export const isStandalone = (): boolean => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(display-mode: standalone)')?.matches) return true;
    return (navigator as Navigator & { standalone?: boolean }).standalone === true;
};

/** Opens the browser's install dialog. False when the browser offers none. */
export const promptInstall = async (): Promise<boolean> => {
    const event = deferred;
    if (!event) return false;
    // An event can be prompted once. The browser sends a new one if it allows another try.
    deferred = null;
    try {
        await event.prompt();
        await event.userChoice;
        return true;
    } catch {
        return false;
    }
};
