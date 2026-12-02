// Texts shown by the code, in the four languages of the integration. The SDK
// accepts a multi-language object wherever the user sees a message (action
// results, toasts, widget labels): Gladys picks the user's language.

export const STATE_LABELS = {
  off: { en: 'Off', fr: 'Arrêté', de: 'Aus', es: 'Apagado' },
  init: { en: 'Starting', fr: 'Démarrage', de: 'Startet', es: 'Iniciando' },
  cleaning: { en: 'Cleaning', fr: 'Nettoyage', de: 'Reinigt', es: 'Limpiando' },
  hold_delay: {
    en: 'Waiting (delayed start)',
    fr: 'En attente (départ différé)',
    de: 'Wartet (verzögerter Start)',
    es: 'En espera (inicio diferido)',
  },
  hold_weekly: {
    en: 'Waiting (weekly schedule)',
    fr: 'En attente (programme hebdo)',
    de: 'Wartet (Wochenprogramm)',
    es: 'En espera (programa semanal)',
  },
  programming: { en: 'Programming', fr: 'Programmation', de: 'Programmierung', es: 'Programación' },
  error: { en: 'Error', fr: 'Erreur', de: 'Fehler', es: 'Error' },
  unknown: { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido' },
};

export const CLEAN_MODE_LABELS = {
  regular: { en: 'Regular', fr: 'Standard', de: 'Standard', es: 'Normal' },
  fast: { en: 'Fast', fr: 'Rapide', de: 'Schnell', es: 'Rápido' },
  floor: { en: 'Floor only', fr: 'Fond seulement', de: 'Nur Boden', es: 'Solo fondo' },
  water: { en: 'Water line', fr: "Ligne d'eau", de: 'Wasserlinie', es: 'Línea de agua' },
  ultra: { en: 'Ultra clean', fr: 'Ultra', de: 'Ultra', es: 'Ultra' },
};

export const MESSAGES = {
  notConfigured: {
    en: 'Enter the MyDolphin Plus email and password in the configuration.',
    fr: "Saisissez l'e-mail et le mot de passe MyDolphin Plus dans la configuration.",
    de: 'Geben Sie E-Mail und Passwort von MyDolphin Plus in der Konfiguration ein.',
    es: 'Introduzca el correo y la contraseña de MyDolphin Plus en la configuración.',
  },
  invalidCredentials: {
    en: 'Login refused: check the email and password of the MyDolphin Plus account.',
    fr: 'Connexion refusée : vérifiez l’e-mail et le mot de passe du compte MyDolphin Plus.',
    de: 'Anmeldung abgelehnt: E-Mail und Passwort des MyDolphin-Plus-Kontos prüfen.',
    es: 'Acceso rechazado: compruebe el correo y la contraseña de la cuenta MyDolphin Plus.',
  },
  cloudUnreachable: {
    en: 'The Maytronics cloud does not answer, retrying.',
    fr: 'Le cloud Maytronics ne répond pas, nouvelle tentative en cours.',
    de: 'Die Maytronics-Cloud antwortet nicht, neuer Versuch läuft.',
    es: 'La nube de Maytronics no responde, reintentando.',
  },
  connected: {
    en: 'Connected to the Maytronics cloud.',
    fr: 'Connecté au cloud Maytronics.',
    de: 'Mit der Maytronics-Cloud verbunden.',
    es: 'Conectado a la nube de Maytronics.',
  },
  orderSent: {
    en: 'Order sent to the robot.',
    fr: 'Ordre envoyé au robot.',
    de: 'Befehl an den Roboter gesendet.',
    es: 'Orden enviada al robot.',
  },
  robotNotFound: {
    en: 'No robot is known yet: check the configuration.',
    fr: "Aucun robot n'est connu : vérifiez la configuration.",
    de: 'Noch kein Roboter bekannt: Konfiguration prüfen.',
    es: 'Aún no se conoce ningún robot: revise la configuración.',
  },
};

/** Multi-language object for "robot <name>: <state>" style texts. */
export const stateLabel = (state) => STATE_LABELS[state] ?? STATE_LABELS.unknown;
