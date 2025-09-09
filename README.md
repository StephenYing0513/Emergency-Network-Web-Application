# UPDATE NOTE
Sigrid is now enabled for this repo.

You have new GitHub Actions Workflow files.

Accept your Sigrid invitation and review the analysis of your repo.

Visit Sigrid at https://sigrid-says.com/cmusvfse

# Emergency Social Network (ESN)
[![CI/CD](https://github.com/cmusv-fse/S25-team-project-fse-sb2/actions/workflows/CICD.yml/badge.svg?branch=main)](https://github.com/cmusv-fse/S25-team-project-fse-sb2/actions/workflows/CICD.yml)

## Table of Contents
- [Emergency Social Network (ESN)](#emergency-social-network-esn)
  - [Table of Contents](#table-of-contents)
  - [Overview](#overview)
  - [KanbanBoard](#kanbanboard)
  - [Installation](#installation)
  - [Features](#features)
  - [Technologies Used](#technologies-used)
    - [Backend](#backend)
    - [Frontend](#frontend)
    - [Communications](#communications)
    - [Editor](#editor)
    - [Additional Libraries](#additional-libraries)
  - [API Documentation](#API-documentation)

---

## Overview
**Emergency Social Network (ESN)** is a social networking application designed to assist civilians during emergency situations like earthquakes, tsunamis, wildfires, and tornadoes. It focuses on building small, responsive communities to address specific needs during crises.

---

## KanbanBoard 
https://github.com/orgs/cmusv-fse/projects/90

---

## Installation

1. Clone the repository
```sh
git clone https://github.com/cmusv-fse/fse-team-project-fse-sb2.git
```
2. Install dependencies

```sh
npm install
```

3. Run Application

```sh
npm run start
```

4. Run Application (dev)

```sh
npm run dev
```  

5. Run Tests (using local mongodb)

```
yarn test
```  

---

## Features
- Provides a **real-time communication platform** for civilians during emergencies.
- Scalable and responsive web application compatible with modern devices.
- Focuses on **ease of use** and **robustness** to ensure usability during critical situations.

---

## Technologies Used

### Backend
The backend is implemented using:
- **Node.js**: A lightweight and fast server-side platform ideal for handling asynchronous I/O and real-time updates.
- **Express.js**: A minimalistic framework for building RESTful APIs efficiently.
- **mongoDB**: For storing and managing persistent data.
  - **Reason**: mongoDB is highly reliable, supports advanced features, and ensures data consistency. It is an excellent choice for handling structured data and complex queries, making it ideal for managing emergency-related information effectively and securely. Moreover, MongoDB Altas offeres a free cluster, which makes team development easier due to the shared database. 

### Frontend
The frontend stack includes:
1. **Core Technologies**: Standard web technologies that ensure compatibility and responsiveness.
- **HTML5**: Page structure & semantics
- **CSS**: Styling & responsive design
- **JavaScript**: Client-side functionality (ES6+) 

### Communications 
Pushing content/notification from server is achieved by using **Socket.io**  
- Advantage: faciliate real-time communications  
- Disadvantages: requires careful management of handling methods and adds complexity to program strcuture  

Handle headful CRUD and headless API requests using **http**
- Advantage: Simplicity, efficiency, performace
- Disadvantages: Unable to handle live information broadcasted from server. 

### Editor

We will use:
- **VSCode**: A popular, feature-rich code editor that supports a wide range of languages and tools.
- **Github Desktop**: A graphical user interface for Git, making it easier to manage version control and collaborate with others.

### Additional Libraries
- [**Nodemon**](https://www.npmjs.com/package/nodemon): Automatically restarts the Node.js application when file changes are detected, simplifying development and testing processes.
- [**Tailwind**](https://tailwindcss.com/): A popular CSS framework that makes designing easier, enhances the user interface and user experience. 

---

## API documentation

- [**Link**](https://fses25b2-1231.onrender.com/api-docs/)
