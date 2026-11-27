import type { Langue } from './types'

// Conditions d'utilisation — texte complet dans les deux langues
// (utilisé par la page /conditions et par la fenêtre de l'inscription)
export interface SectionConditions { titre: string; paragraphes: string[]; liste?: string[]; apresListe?: string[] }

const FR: SectionConditions[] = [
  { titre: '1. Admissibilité et affiliation Amway', paragraphes: [
    'En créant un compte sur la plateforme ACCESLYBERTECH, vous confirmez que vous êtes un Propriétaire de Commerce Indépendant (PCI) dûment affilié à Amway Canada Corporation ou à une filiale reconnue d\'Amway dans votre pays de résidence.',
    'Vous confirmez également que votre inscription auprès d\'Amway est complétée, active et en règle au moment de votre demande d\'adhésion à cette plateforme. Toute modification à votre statut Amway doit être signalée à l\'administrateur de la plateforme dans les meilleurs délais.',
  ] },
  { titre: '2. Exactitude des informations', paragraphes: [
    'Vous certifiez que toutes les informations fournies lors de votre inscription — incluant votre nom, prénom, adresse, numéro de PCI Amway, date d\'inscription Amway, coordonnées et toute autre information demandée — sont exactes, complètes et véridiques au moment de leur soumission.',
    'Vous vous engagez à maintenir vos informations à jour et à notifier l\'administrateur de tout changement significatif. La plateforme se réserve le droit de suspendre ou de révoquer tout compte dont les informations s\'avèrent inexactes, incomplètes ou frauduleuses.',
  ] },
  { titre: '3. Accès et sécurité du compte', paragraphes: [
    'Votre compte est strictement personnel et non transférable. Vous êtes responsable de maintenir la confidentialité de vos identifiants de connexion. Toute activité effectuée depuis votre compte est réputée avoir été effectuée par vous.',
    'En cas de compromission de votre compte ou d\'utilisation non autorisée, vous devez en informer immédiatement l\'administrateur de la plateforme. ACCESLYBERTECH ne saurait être tenu responsable des dommages résultant d\'un accès non autorisé dû à une négligence de votre part.',
  ] },
  { titre: '4. Utilisation de la plateforme', paragraphes: [
    'La plateforme ACCESLYBERTECH est réservée exclusivement aux PCIs du réseau Yager Group – Famille Germain. Elle est destinée à la gestion d\'événements, à la communication interne et à la consultation de documents liés à vos activités Amway.',
    'Il vous est strictement interdit de :',
  ], liste: [
    'Partager votre accès avec des tiers non autorisés',
    'Utiliser la plateforme à des fins commerciales autres que celles liées à vos activités Amway',
    'Reproduire, distribuer ou exploiter le contenu de la plateforme sans autorisation écrite',
    'Tenter d\'accéder à des sections réservées à d\'autres rôles ou utilisateurs',
  ] },
  { titre: '5. Billets et événements', paragraphes: [
    'L\'achat de billets via la plateforme est soumis aux conditions tarifaires en vigueur au moment de la transaction. Les tarifs peuvent varier selon votre statut (sans frais, tarif régulier, paliers de prix) et selon la date d\'achat.',
    'Les remboursements sont traités conformément à la politique de remboursement d\'ACCESLYBERTECH. Un billet remboursé ne peut pas être réutilisé. Les billets sont nominatifs et non transférables.',
  ] },
  { titre: '6. Protection des renseignements personnels', paragraphes: [
    'Les informations personnelles collectées lors de votre inscription sont utilisées exclusivement pour la gestion de votre compte, la communication d\'événements et les activités liées au réseau Yager Group – Famille Germain.',
    'Vos données ne seront pas vendues, louées ou partagées avec des tiers à des fins commerciales. Elles sont stockées de manière sécurisée conformément aux lois applicables en matière de protection des renseignements personnels au Canada (Loi 25) et dans votre juridiction de résidence.',
  ] },
  { titre: '7. Communications', paragraphes: [
    'En acceptant ces conditions, vous consentez à recevoir des communications électroniques de la part de la plateforme ACCESLYBERTECH, incluant des confirmations de billets, des annonces d\'événements et des notifications administratives.',
    'Vous pouvez retirer votre consentement aux communications marketing en tout temps en contactant l\'administrateur de la plateforme.',
  ] },
  { titre: '8. Modification et résiliation', paragraphes: [
    'ACCESLYBERTECH se réserve le droit de modifier ces conditions d\'utilisation en tout temps. Les modifications seront communiquées via la plateforme. La poursuite de l\'utilisation de la plateforme après notification vaut acceptation des nouvelles conditions.',
    'ACCESLYBERTECH se réserve le droit de suspendre ou de résilier tout compte qui contreviendrait aux présentes conditions, sans préavis et sans obligation de remboursement pour les services déjà rendus.',
  ] },
  { titre: '9. Droit applicable', paragraphes: [
    'Les présentes conditions d\'utilisation sont régies par les lois de la province de Québec et les lois fédérales du Canada applicables. Tout litige sera soumis à la juridiction exclusive des tribunaux compétents du Québec.',
  ] },
]

const EN: SectionConditions[] = [
  { titre: '1. Eligibility and Amway affiliation', paragraphes: [
    'By creating an account on the ACCESLYBERTECH platform, you confirm that you are an Independent Business Owner (IBO) duly affiliated with Amway Canada Corporation or with a recognized Amway affiliate in your country of residence.',
    'You also confirm that your Amway registration is complete, active and in good standing at the time of your request to join this platform. Any change to your Amway status must be reported to the platform administrator as soon as possible.',
  ] },
  { titre: '2. Accuracy of information', paragraphes: [
    'You certify that all the information provided during your registration — including your first and last name, address, Amway IBO number, Amway registration date, contact information and any other information requested — is accurate, complete and true at the time it is submitted.',
    'You agree to keep your information up to date and to notify the administrator of any significant change. The platform reserves the right to suspend or revoke any account whose information proves to be inaccurate, incomplete or fraudulent.',
  ] },
  { titre: '3. Account access and security', paragraphes: [
    'Your account is strictly personal and non-transferable. You are responsible for keeping your sign-in credentials confidential. Any activity carried out from your account is deemed to have been carried out by you.',
    'If your account is compromised or used without authorization, you must inform the platform administrator immediately. ACCESLYBERTECH cannot be held liable for damages resulting from unauthorized access due to negligence on your part.',
  ] },
  { titre: '4. Use of the platform', paragraphes: [
    'The ACCESLYBERTECH platform is reserved exclusively for IBOs of the Yager Group – Germain Family network. It is intended for event management, internal communication and access to documents related to your Amway activities.',
    'You are strictly prohibited from:',
  ], liste: [
    'Sharing your access with unauthorized third parties',
    'Using the platform for commercial purposes other than those related to your Amway activities',
    'Reproducing, distributing or exploiting the platform\'s content without written permission',
    'Attempting to access sections reserved for other roles or users',
  ] },
  { titre: '5. Tickets and events', paragraphes: [
    'Ticket purchases through the platform are subject to the pricing conditions in effect at the time of the transaction. Prices may vary according to your status (no charge, regular price, price tiers) and the date of purchase.',
    'Refunds are processed in accordance with ACCESLYBERTECH\'s refund policy. A refunded ticket cannot be reused. Tickets are issued in the holder\'s name and are non-transferable.',
  ] },
  { titre: '6. Protection of personal information', paragraphes: [
    'The personal information collected during your registration is used exclusively to manage your account, to communicate about events and for activities related to the Yager Group – Germain Family network.',
    'Your data will not be sold, rented or shared with third parties for commercial purposes. It is stored securely in accordance with the applicable personal information protection laws in Canada (Quebec\'s Law 25) and in your jurisdiction of residence.',
  ] },
  { titre: '7. Communications', paragraphes: [
    'By accepting these terms, you consent to receive electronic communications from the ACCESLYBERTECH platform, including ticket confirmations, event announcements and administrative notifications.',
    'You may withdraw your consent to marketing communications at any time by contacting the platform administrator.',
  ] },
  { titre: '8. Changes and termination', paragraphes: [
    'ACCESLYBERTECH reserves the right to modify these terms of use at any time. Changes will be communicated through the platform. Continued use of the platform after notification constitutes acceptance of the new terms.',
    'ACCESLYBERTECH reserves the right to suspend or terminate any account that violates these terms, without notice and with no obligation to refund services already rendered.',
  ] },
  { titre: '9. Governing law', paragraphes: [
    'These terms of use are governed by the laws of the Province of Quebec and the applicable federal laws of Canada. Any dispute shall be submitted to the exclusive jurisdiction of the competent courts of Quebec.',
  ] },
]

export function sectionsConditions(langue: Langue): SectionConditions[] {
  return langue === 'en' ? EN : FR
}
