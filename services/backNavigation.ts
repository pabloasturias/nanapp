/** Local overlays get first refusal before Android navigates away from their parent screen. */
export function createOverlayBackStack() {
    const handlers: { id: symbol; priority: number; back: () => void }[] = [];
    let pendingNavigation: (() => void) | undefined;
    return {
        register(back: () => void, priority = 0) {
            const entry = { id: Symbol(), priority, back };
            handlers.push(entry);
            return () => {
                const index = handlers.findIndex(candidate => candidate.id === entry.id);
                if (index >= 0) {
                    handlers.splice(index, 1);
                    if (!handlers.length && pendingNavigation) {
                        const navigate=pendingNavigation;
                        pendingNavigation=undefined;
                        queueMicrotask(navigate);
                    }
                }
            };
        },
        dispatch() {
            let top: typeof handlers[number] | undefined;
            for (const entry of handlers) if (!top || entry.priority >= top.priority) top = entry;
            if (!top) return false;
            // A busy overlay still consumes Back; it must not expose the parent screen.
            top.back();
            return true;
        },
        deferNavigation(navigate: () => void) {
            if (!handlers.length) return false;
            pendingNavigation=navigate;
            return true;
        }
    };
}

const overlays = createOverlayBackStack();
export const registerOverlayBack = overlays.register;
export const dispatchOverlayBack = overlays.dispatch;
export const deferOverlayNavigation = overlays.deferNavigation;
