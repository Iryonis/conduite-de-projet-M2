
# 🎯 Issue Tracker – Frontend

## 📝 Description

Cette partie du projet correspond au **frontend Angular** de l’application *Issue Tracker*.
Elle gère l’interface utilisateur (authentification, tableau de bord, navigation, etc.) et communique avec le backend via une API REST.

---

## ⚙️ Installation

### 1️⃣ Cloner le projet

```bash
git clone https://gitlab.emi.u-bordeaux.fr/baprevot/conduite-de-projet-developpement.git
```

### 2️⃣ Accéder au dossier du frontend

```bash
cd frontend
```

### 3️⃣ Installer les dépendances

```bash
npm install
```

### 4️⃣ Lancer le serveur Angular

```bash
ng serve
```

👉 L’application sera accessible sur :
[http://localhost:4200](http://localhost:4200)

---

## 💡 Fonctionnalités principales

* Page **Connexion** avec gestion du JWT
* Page **Inscription** (validation + enregistrement utilisateur)
* **Navbar responsive** avec icônes et boutons (Connexion / Créer un compte / Déconnexion)
* **Dashboard responsive** :

  * Affiche les infos utilisateur (nom, email)
  * Section statistiques
  * Activité récente
  * Actions rapides (nouvelle action, voir historique, paramètres)
* **Gestion automatique du token** (stockage, expiration, suppression au logout)

---

## 🛠️ Technologies

* **Angular 17+**
* **Tailwind CSS**
* **TypeScript**
* **JWT Authentication**

---

## 👥 Équipe

Développé dans le cadre du module *Conduite de Projet Développement* à l’Université de Bordeaux.

**Contributeurs :**

* Guilhem Bonnefous
* Adam Badaoui
* Bastien Prévot


