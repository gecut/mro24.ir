export type NoticeTone = "danger" | "info" | "success" | "warning";

/** What a feature tells the visitor, for the look to show in its own way. */
export type Notice = { text: string; tone: NoticeTone };

/** A short message at the top of the screen, about something that just happened. */
export type ToastMessage = { description?: string; title: string; tone: NoticeTone };

/** How a feature says a `ToastMessage`: the look gives it `showToast`. */
export type Tell = (message: ToastMessage) => void;
