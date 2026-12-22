# Guide de Publication Google Play Store (TWA / PWA) · Edumentorya One

Ce guide répertorie toutes les étapes pour empaqueter **Edumentorya One** en tant qu'application Android native via les **Trusted Web Activities (TWA)** et la publier sur le **Google Play Console**.

---

## 1. Prérequis sur votre serveur
Votre application Next.js doit être déployée sur un serveur de production en **HTTPS** (par exemple `https://edumentorya.bj`).

Le fichier de liaison **Digital Asset Links** est déjà en place dans le projet à l'emplacement :
`public/.well-known/assetlinks.json`

---

## 2. Installation de Bubblewrap (Outil Google TWA)
Assurez-vous d'avoir **Node.js** et le **JDK Android** (Java Development Kit) installés sur votre machine, puis installez le CLI Bubblewrap :

```bash
npm install -g @bubblewrap/cli
```

---

## 3. Initialisation du Projet Android
Lancez la commande suivante en pointant vers votre manifeste de production :

```bash
bubblewrap init --manifest=https://edumentorya.bj/manifest.json
```

L'outil vous demandera :
- Le package name (ex: `com.edumentorya.one`)
- Le chemin du JDK / Android SDK
- Les couleurs de splash screen et d'icône

---

## 4. Génération du package AAB (Android App Bundle)
Une fois initialisé, compilez votre application pour le Play Store :

```bash
bubblewrap build
```

Cela générera un fichier `app-release-bundle.aab` signé (ou prêt à signer avec votre keystore de production).

---

## 5. Configuration finale du Digital Asset Links
1. Récupérez l'empreinte **SHA-256** de votre certificat de signature (Keystore) généré par Bubblewrap ou votre clé de signature Play Store.
2. Mettez à jour le fichier `public/.well-known/assetlinks.json` avec votre véritable `package_name` et `sha256_cert_fingerprints`.
3. Redéployez votre site web. Le lien sera accessible à l'adresse :
   `https://edumentorya.bj/.well-known/assetlinks.json`
4. Cela permettra à Google Play de vérifier l'appartenance de votre domaine et de masquer la barre d'adresse du navigateur dans l'application Android.
