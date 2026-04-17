class TerminalResume {
  constructor() {
    this.output = document.getElementById("output");
    this.input = document.getElementById("command-input");
    this.terminal = document.querySelector(".terminal");
    this.terminalContainer = document.querySelector(".terminal-container");
    this.contextMenu = document.querySelector(".context-menu");
    this.terminals = [{ input: this.input, history: [], historyIndex: -1 }];
    this.activeTerminal = 0;
    this.activeTerminalContent = null;
    this.resizing = null;

    this.currentTheme = localStorage.getItem("theme") || "default";
    this.projects = [];
    this.skills = {};
    this.gameActive = false;
    this.gameHandler = null;

    this.themeModal = document.getElementById("theme-modal");
    this.projectsModal = document.getElementById("projects-modal");
    this.skillsModal = document.getElementById("skills-modal");
    this.themeToggle = document.getElementById("theme-toggle");

    this.setupEventListeners();
    this.loadProjects();
    this.loadSkills();
    this.init();
  }

  init() {
    this.handleThemeChange(this.currentTheme);

    document.querySelectorAll(".close-button").forEach((button) => {
      button.addEventListener("click", () => {
        this.closeModal(button.closest(".modal"));
      });
    });

    this.themeToggle.addEventListener("click", () => {
      this.showModal(this.themeModal);
    });

    document.querySelectorAll(".theme-option").forEach((option) => {
      option.addEventListener("click", () => {
        this.handleThemeChange(option.dataset.theme);
      });
    });

    this.printWelcomeMessage();
    this.input.focus();
    this.setupContextMenu();
  }

  setupContextMenu() {
    this.terminalContainer.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      const terminalContent = e.target.closest(".terminal-content");
      if (terminalContent) {
        this.activeTerminalContent = terminalContent;
        this.showContextMenu(e.clientX, e.clientY);
      }
    });

    document.addEventListener("click", () => {
      this.contextMenu.classList.remove("active");
    });

    this.contextMenu.addEventListener("click", (e) => {
      const action = e.target.dataset.action;
      if (action) this.handleContextMenuAction(action);
    });
  }

  showContextMenu(x, y) {
    this.contextMenu.style.left = `${x}px`;
    this.contextMenu.style.top = `${y}px`;
    this.contextMenu.classList.add("active");
    const closeOption = this.contextMenu.querySelector('[data-action="close-split"]');
    const isMainTerminal = this.activeTerminalContent === this.terminalContainer.firstElementChild;
    closeOption.style.display = isMainTerminal ? "none" : "block";
  }

  handleContextMenuAction(action) {
    if (!this.activeTerminalContent) return;
    switch (action) {
      case "split-h": this.splitTerminal("horizontal", this.activeTerminalContent); break;
      case "split-v": this.splitTerminal("vertical", this.activeTerminalContent); break;
      case "close-split": this.closeSplit(this.activeTerminalContent); break;
    }
    this.contextMenu.classList.remove("active");
  }

  setupEventListeners() {
    this.terminalContainer.addEventListener("click", (e) => {
      const terminalContent = e.target.closest(".terminal-content");
      if (terminalContent) {
        const input = terminalContent.querySelector("input");
        if (input) {
          input.focus();
          this.activeTerminal = this.terminals.findIndex((t) => t.input === input);
        }
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "h") {
        e.preventDefault();
        const activeContent = this.terminals[this.activeTerminal].input.closest(".terminal-content");
        if (activeContent) this.splitTerminal("horizontal", activeContent);
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        const activeContent = this.terminals[this.activeTerminal].input.closest(".terminal-content");
        if (activeContent) this.splitTerminal("vertical", activeContent);
      }
    });

    this.setupInputHandlers(this.input);
  }

  setupInputHandlers(inputElement) {
    inputElement.addEventListener("keydown", (e) => {
      const terminal = this.terminals.find((t) => t.input === inputElement);
      if (!terminal) return;

      if (e.key === "Enter") {
        this.handleCommand(inputElement);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this.navigateHistory("up", terminal);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        this.navigateHistory("down", terminal);
      } else if (e.key === "l" && e.ctrlKey) {
        e.preventDefault();
        const outputElement = inputElement.closest(".terminal-content").querySelector("[id^='output']");
        outputElement.innerHTML = "";
        this.printWelcomeMessage(outputElement);
      } else if (e.key === "Tab") {
        e.preventDefault();
        this.handleTabCompletion(inputElement);
      }
    });
  }

  handleTabCompletion(inputElement) {
    const currentInput = inputElement.value.toLowerCase().trim();
    const commands = ["help","about","skills","experience","education","contact","clear","projects","skills-visual","game","exit-game","matrix","stop-matrix","calc","calculate"];
    const matches = commands.filter((cmd) => cmd.startsWith(currentInput));
    if (matches.length === 1) {
      inputElement.value = matches[0];
    } else if (matches.length > 1 && currentInput) {
      const outputElement = inputElement.closest(".terminal-content").querySelector("[id^='output']");
      this.printToOutput(outputElement, `\nPossible commands:\n${matches.join("  ")}`, "info");
    }
  }

  navigateHistory(direction, terminal) {
    if (direction === "up" && terminal.historyIndex < terminal.history.length - 1) terminal.historyIndex++;
    else if (direction === "down" && terminal.historyIndex > -1) terminal.historyIndex--;
    if (terminal.historyIndex >= 0 && terminal.historyIndex < terminal.history.length)
      terminal.input.value = terminal.history[terminal.history.length - 1 - terminal.historyIndex];
    else terminal.input.value = "";
  }

  splitTerminal(direction, sourceTerminal) {
    const parentContainer = sourceTerminal.parentElement;
    const isAlreadySplit = parentContainer.children.length > 1;
    const splitClass = direction === "horizontal" ? "split-h" : "split-v";
    if (!isAlreadySplit || !parentContainer.classList.contains(splitClass)) {
      const newContainer = document.createElement("div");
      newContainer.className = `terminal-container ${splitClass}`;
      sourceTerminal.parentElement.insertBefore(newContainer, sourceTerminal);
      newContainer.appendChild(sourceTerminal);
      this.createNewTerminalContent(newContainer);
    } else {
      this.createNewTerminalContent(parentContainer);
    }
  }

  createNewTerminalContent(container) {
    const newContent = document.createElement("div");
    newContent.className = "terminal-content";
    const timestamp = Date.now();
    newContent.innerHTML = `
      <div id="output-${timestamp}" class="terminal-output"></div>
      <div class="input-line">
        <span class="prompt">➜</span>
        <input type="text" id="command-input-${timestamp}" class="command-input" />
      </div>
    `;
    if (container.children.length > 0) {
      const handle = document.createElement("div");
      handle.className = `resize-handle ${container.classList.contains("split-h") ? "horizontal" : "vertical"}`;
      container.lastElementChild.appendChild(handle);
      this.setupResizeHandle(handle);
    }
    container.appendChild(newContent);
    const newInput = newContent.querySelector(".command-input");
    this.setupInputHandlers(newInput);
    this.terminals.push({ input: newInput, history: [], historyIndex: -1 });
    const newOutput = newContent.querySelector(`#output-${timestamp}`);
    this.printWelcomeMessage(newOutput);
    newInput.focus();
    this.activeTerminal = this.terminals.length - 1;
  }

  setupResizeHandle(handle) {
    const isHorizontal = handle.classList.contains("horizontal");
    const startResize = (e) => {
      e.preventDefault();
      this.resizing = { handle, startX: e.clientX, startY: e.clientY, parentContainer: handle.closest(".terminal-container"), element: handle.parentElement, initialSize: isHorizontal ? handle.parentElement.offsetWidth : handle.parentElement.offsetHeight };
      document.addEventListener("mousemove", resize);
      document.addEventListener("mouseup", stopResize);
    };
    const resize = (e) => {
      if (!this.resizing) return;
      const { parentContainer, element, startX, startY, initialSize } = this.resizing;
      const containerRect = parentContainer.getBoundingClientRect();
      if (isHorizontal) {
        const newWidth = initialSize + (e.clientX - startX);
        const maxWidth = containerRect.width - 150;
        if (newWidth >= 150 && newWidth <= maxWidth) { element.style.flex = "none"; element.style.width = `${(newWidth / containerRect.width) * 100}%`; }
      } else {
        const newHeight = initialSize + (e.clientY - startY);
        const maxHeight = containerRect.height - 100;
        if (newHeight >= 100 && newHeight <= maxHeight) { element.style.flex = "none"; element.style.height = `${(newHeight / containerRect.height) * 100}%`; }
      }
    };
    const stopResize = () => {
      this.resizing = null;
      document.removeEventListener("mousemove", resize);
      document.removeEventListener("mouseup", stopResize);
    };
    handle.addEventListener("mousedown", startResize);
  }

  closeSplit(terminalContent) {
    const parentContainer = terminalContent.parentElement;
    if (parentContainer.children.length <= 1) return;
    const terminalIndex = this.terminals.findIndex((t) => t.input === terminalContent.querySelector("input"));
    if (terminalIndex !== -1) this.terminals.splice(terminalIndex, 1);
    parentContainer.removeChild(terminalContent);
    if (parentContainer.children.length === 1) {
      const grandParent = parentContainer.parentElement;
      const singleChild = parentContainer.firstElementChild;
      grandParent.insertBefore(singleChild, parentContainer);
      grandParent.removeChild(parentContainer);
    }
    this.activeTerminal = 0;
    if (this.terminals[0]) this.terminals[0].input.focus();
  }

  printToOutput(outputElement, text, className = "", useTypewriter = false) {
    if (!text) { outputElement.innerHTML = ""; return Promise.resolve(); }
    const line = document.createElement("div");
    line.className = className;
    line.style.whiteSpace = "pre-wrap";
    line.style.marginBottom = "0.5rem";
    outputElement.appendChild(line);
    this.scrollToBottom(outputElement.closest(".terminal-content"));
    if (useTypewriter && !text.includes("<")) return this.typeText(line, text, 20);
    else if (useTypewriter && text.includes("<")) return this.typeHTML(line, text, 20);
    else { line.innerHTML = text; return Promise.resolve(); }
  }

  typeText(element, text, speed = 20) {
    return new Promise((resolve) => {
      let i = 0;
      const interval = setInterval(() => {
        if (i < text.length) { element.textContent += text[i]; i++; this.scrollToBottom(element.closest(".terminal-content")); }
        else { clearInterval(interval); resolve(); }
      }, speed);
    });
  }

  typeHTML(element, html, speed = 15) {
    return new Promise((resolve) => {
      element.innerHTML = "";
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = html;
      const allNodes = [];
      const collectNodes = (node) => { if (node.nodeType === Node.TEXT_NODE) allNodes.push(node.textContent); else if (node.nodeType === Node.ELEMENT_NODE) { allNodes.push({ open: node.outerHTML.split(node.innerHTML)[0], close: `</${node.tagName.toLowerCase()}>`, children: Array.from(node.childNodes) }); } };
      Array.from(tempDiv.childNodes).forEach(collectNodes);
      element.innerHTML = html;
      resolve();
    });
  }

  scrollToBottom(terminalContent) {
    if (!terminalContent) return;
    if (terminalContent.scrollHeight > terminalContent.clientHeight) {
      const maxScroll = terminalContent.scrollHeight - terminalContent.clientHeight;
      if (terminalContent.scrollTop < maxScroll) {
        terminalContent.scrollTop = maxScroll;
        requestAnimationFrame(() => { terminalContent.scrollTop = maxScroll; });
      }
    }
  }

  handleCommand(inputElement) {
    const terminal = this.terminals.find((t) => t.input === inputElement);
    if (!terminal) return;
    const command = inputElement.value.trim().toLowerCase();
    const outputElement = inputElement.closest(".terminal-content").querySelector("[id^='output']");
    this.printToOutput(outputElement, `➜ ${command}`, "command");
    terminal.history.push(command);
    terminal.historyIndex = -1;
    inputElement.value = "";
    const [cmd, ...args] = command.split(" ");
    switch (cmd) {
      case "help":        this.showHelp(outputElement); break;
      case "about":       this.showAbout(outputElement); break;
      case "experience":  this.showExperience(outputElement); break;
      case "education":   this.showEducation(outputElement); break;
      case "skills":      this.showSkills(outputElement); break;
      case "contact":     this.showContact(outputElement); break;
      case "clear":       outputElement.innerHTML = ""; this.printWelcomeMessage(outputElement); break;
      case "projects":    this.showProjects(); break;
      case "skills-visual": this.showSkillsVisualization(); break;
      case "game":        this.initGame(); break;
      case "exit-game":   this.endGame(); this.printToOutput(outputElement, "Game exited.", "info"); break;
      case "matrix":      this.startMatrixEffect(outputElement); break;
      case "stop-matrix": this.stopMatrixEffect(); this.printToOutput(outputElement, "Matrix effect stopped.", "info"); break;
      case "calc":
      case "calculate":   this.calculate(args.join(" "), outputElement); break;
      case "":            break;
      default:            this.printToOutput(outputElement, `Command not found: ${command}. Type 'help' for available commands.`, "error");
    }
    this.scrollToBottom(outputElement.closest(".terminal-content"));
  }

  printWelcomeMessage(outputElement = this.output) {
    const asciiArt = `███████╗ █████╗ ██╗███████╗
██╔════╝██╔══██╗██║╚══███╔╝
█████╗  ███████║██║  ███╔╝
██╔══╝  ██╔══██║██║ ███╔╝
██║     ██║  ██║██║███████╗
╚═╝     ╚═╝  ╚═╝╚═╝╚══════╝`;

    const divider = "─────────────────────────────────────────────────";
    const welcome =
      this.wrapWithColor(asciiArt + "\n", "#66d9ef") +
      this.wrapWithColor(divider + "\n", "#555555") +
      this.wrapWithColor("         Interactive Terminal Resume  •  Mohammed Faiz\n", "#888888") +
      this.wrapWithColor("               AI Developer  •  Python  •  FastAPI\n", "#666666") +
      this.wrapWithColor(divider + "\n\n", "#555555") +
      this.wrapWithColor("Type ", "#666666") + this.wrapWithColor("'help'", "#87af87") + this.wrapWithColor(" to see available commands\n", "#666666") +
      this.wrapWithColor("Press ", "#666666") + this.wrapWithColor("'tab'", "#87af87") + this.wrapWithColor(" to auto-complete", "#666666");

    const helpDiv = document.createElement("div");
    helpDiv.innerHTML = welcome;
    outputElement.appendChild(helpDiv);
    this.scrollToBottom(outputElement.closest(".terminal-content"));
  }

  showHelp(outputElement = this.output) {
    const content =
      this.wrapWithColor("🚀 Available Commands\n\n", "#ffff00") +
      this.wrapWithColor("Main Commands:\n", "#00ffff") +
      this.wrapWithColor("• help", "#98fb98") + "       " + this.wrapWithColor("Show this help message\n", "#ffffff") +
      this.wrapWithColor("• about", "#98fb98") + "      " + this.wrapWithColor("Display my professional summary\n", "#ffffff") +
      this.wrapWithColor("• skills", "#98fb98") + "     " + this.wrapWithColor("View my technical skills\n", "#ffffff") +
      this.wrapWithColor("• experience", "#98fb98") + " " + this.wrapWithColor("Show my work experience\n", "#ffffff") +
      this.wrapWithColor("• education", "#98fb98") + "  " + this.wrapWithColor("View my education\n", "#ffffff") +
      this.wrapWithColor("• contact", "#98fb98") + "    " + this.wrapWithColor("Get my contact information\n", "#ffffff") +
      this.wrapWithColor("• clear", "#98fb98") + "      " + this.wrapWithColor("Clear the terminal\n\n", "#ffffff") +
      this.wrapWithColor("Utility Commands:\n", "#00ffff") +
      this.wrapWithColor("• projects", "#98fb98") + "   " + this.wrapWithColor("View my project showcase\n", "#ffffff") +
      this.wrapWithColor("• skills-visual", "#98fb98") + " " + this.wrapWithColor("Show skills visualization\n", "#ffffff") +
      this.wrapWithColor("• game", "#98fb98") + "       " + this.wrapWithColor("Play snake game\n", "#ffffff") +
      this.wrapWithColor("• matrix", "#98fb98") + "     " + this.wrapWithColor("Trigger matrix effect\n", "#ffffff") +
      this.wrapWithColor("• calc [expr]", "#98fb98") + " " + this.wrapWithColor("Calculate a math expression\n", "#ffffff");

    this.printToOutput(outputElement, content, "info");
  }

  showAbout(outputElement = this.output) {
    const content =
      this.wrapWithColor("👤 About Mohammed Faiz\n\n", "#ffff00") +
      this.wrapWithColor("Name:      ", "#00ffff") + this.wrapWithColor("Mohammed Faiz\n", "#ffffff") +
      this.wrapWithColor("Role:      ", "#00ffff") + this.wrapWithColor("Python AI Developer\n", "#ffffff") +
      this.wrapWithColor("Location:  ", "#00ffff") + this.wrapWithColor("Chennai, Tamil Nadu, India\n", "#ffffff") +
      this.wrapWithColor("Email:     ", "#00ffff") + this.wrapWithColor("mohammedfaiz272003@gmail.com\n", "#ffffff") +
      this.wrapWithColor("Phone:     ", "#00ffff") + this.wrapWithColor("+91 7305755259\n\n", "#ffffff") +
      this.wrapWithColor("Summary:\n", "#00ffff") +
      this.wrapWithColor(
        "Aspiring AI Developer with hands-on experience in Python-based application\n" +
        "development and AI-driven systems during a 6-month internship at NewsIT.\n" +
        "Skilled in building RAG systems, multimodal AI pipelines, and RESTful APIs.\n" +
        "Passionate about Generative AI, LLMs, and automation.\n",
        "#cccccc"
      );
    this.printToOutput(outputElement, content, "info");
  }

  showExperience(outputElement = this.output) {
    const content =
      this.wrapWithColor("💼 Work Experience\n\n", "#ffff00") +
      this.wrapWithColor("NewsIT", "#ff8c00") + this.wrapWithColor(" | Oct 2025 – Present\n", "#888888") +
      this.wrapWithColor("Python AI Developer Intern · Chennai, India\n\n", "#98fb98") +
      this.wrapWithColor("Project 1: AI-Powered Multimodal Fact-Checking System\n", "#00ffff") +
      this.wrapWithColor(
        "  • Built backend APIs using FastAPI to validate user-submitted claims\n" +
        "  • Integrated Generative AI models for structured response generation\n" +
        "  • Designed multi-step pipeline for automated fact verification\n" +
        "  • Implemented caching & storage using MongoDB\n" +
        "  • Handled multimodal inputs (text, image, video, audio)\n\n",
        "#cccccc"
      ) +
      this.wrapWithColor("Project 2: RAG AI Chatbot for Document Q&A\n", "#00ffff") +
      this.wrapWithColor(
        "  • Built RESTful APIs with FastAPI for document upload & Q&A workflows\n" +
        "  • Implemented document processing using LangChain + PDF parsing\n" +
        "  • Developed vector search using ChromaDB for relevant content retrieval\n" +
        "  • Integrated Generative AI for context-aware responses\n" +
        "  • Built responsive React + Tailwind CSS frontend\n",
        "#cccccc"
      );
    this.printToOutput(outputElement, content, "info");
  }

  showEducation(outputElement = this.output) {
    const content =
      this.wrapWithColor("🎓 Education\n\n", "#ffff00") +
      this.wrapWithColor("Bachelor of Engineering\n", "#ff8c00") +
      this.wrapWithColor("Major: ", "#888888") + this.wrapWithColor("Information Technology\n", "#ffffff") +
      this.wrapWithColor("College: ", "#888888") + this.wrapWithColor("Aalim Muhammed Salegh College of Engineering\n", "#ffffff") +
      this.wrapWithColor("Period: ", "#888888") + this.wrapWithColor("Jun 2021 – Jun 2025\n", "#ffffff") +
      this.wrapWithColor("CGPA: ", "#888888") + this.wrapWithColor("7.6 / 10\n\n", "#ffffff") +
      this.wrapWithColor("📜 Certifications\n\n", "#ffff00") +
      this.wrapWithColor("  🏆 ", "#ffd700") + this.wrapWithColor("MongoDB Data Modelling Introduction", "#ffffff") + this.wrapWithColor(" · Smartbridge\n", "#888888") +
      this.wrapWithColor("  ☕ ", "#ffd700") + this.wrapWithColor("Java Programming Fundamentals", "#ffffff") + this.wrapWithColor(" · Great Learning\n", "#888888") +
      this.wrapWithColor("  🤖 ", "#ffd700") + this.wrapWithColor("Robotics Internship", "#ffffff") + this.wrapWithColor(" · KODACY with SPACE\n", "#888888") +
      this.wrapWithColor("  ☁️  ", "#ffd700") + this.wrapWithColor("Journey to Cloud Computing", "#ffffff") + this.wrapWithColor(" · IBM SkillsBuild\n", "#888888");
    this.printToOutput(outputElement, content, "info");
  }

  showSkills(outputElement = this.output) {
    const content =
      this.wrapWithColor("🛠️ Technical Skills\n\n", "#ffff00") +
      this.wrapWithColor("AI & Machine Learning:\n", "#00ffff") +
      this.wrapWithColor("  Generative AI  •  LangChain  •  RAG Systems  •  ChromaDB  •  Embeddings\n\n", "#cccccc") +
      this.wrapWithColor("Backend & APIs:\n", "#00ffff") +
      this.wrapWithColor("  Python  •  FastAPI  •  REST APIs  •  JWT Auth  •  OAuth2  •  Pydantic\n\n", "#cccccc") +
      this.wrapWithColor("Frontend:\n", "#00ffff") +
      this.wrapWithColor("  React  •  HTML5  •  CSS3  •  JavaScript  •  Tailwind CSS\n\n", "#cccccc") +
      this.wrapWithColor("Cloud & DevOps:\n", "#00ffff") +
      this.wrapWithColor("  AWS S3  •  Docker  •  Vercel  •  Render  •  Git & GitHub\n\n", "#cccccc") +
      this.wrapWithColor("Databases:\n", "#00ffff") +
      this.wrapWithColor("  MongoDB  •  PostgreSQL  •  Redis  •  ChromaDB (vector)\n\n", "#cccccc") +
      this.wrapWithColor("Tools:\n", "#00ffff") +
      this.wrapWithColor("  VS Code  •  PyCharm  •  Claude AI  •  Cursor  •  Figma  •  Copilot\n", "#cccccc");
    this.printToOutput(outputElement, content, "info");
  }

  showContact(outputElement = this.output) {
    const content =
      this.wrapWithColor("📬 Contact Information\n\n", "#ffff00") +
      this.wrapWithColor("📧 Email:    ", "#00ffff") + this.wrapWithColor("mohammedfaiz272003@gmail.com\n", "#ffffff") +
      this.wrapWithColor("📱 Phone:    ", "#00ffff") + this.wrapWithColor("+91 7305755259\n", "#ffffff") +
      this.wrapWithColor("💼 LinkedIn: ", "#00ffff") + this.wrapWithColor("linkedin.com/in/mohammedfaiz27\n", "#ffffff") +
      this.wrapWithColor("🐙 GitHub:   ", "#00ffff") + this.wrapWithColor("github.com/Mohammedfaiz-27\n", "#ffffff") +
      this.wrapWithColor("📍 Location: ", "#00ffff") + this.wrapWithColor("Chennai, Tamil Nadu, India\n", "#ffffff");
    this.printToOutput(outputElement, content, "info");
  }

  loadProjects() {
    this.projects = [
      {
        title: "AI-Powered Multimodal Fact-Checking System",
        description: "AI fact-checking web app verifying claims from text, images, video, and audio using LLMs and MongoDB.",
        tech: ["FastAPI", "Generative AI", "MongoDB", "Python", "Multimodal"],
        type: "Internship"
      },
      {
        title: "RAG AI Chatbot for Document Q&A",
        description: "RAG-powered chatbot answering questions from uploaded PDFs using LangChain, ChromaDB, and GenAI models.",
        tech: ["FastAPI", "LangChain", "ChromaDB", "React", "RAG"],
        type: "Internship"
      },
      {
        title: "Photo Library Web App with Cloud Storage",
        description: "Scalable photo library with CRUD operations and AWS S3 for cloud storage, with metadata management.",
        tech: ["FastAPI", "AWS S3", "Python", "CRUD"],
        type: "Personal"
      },
      {
        title: "Sales & Lead Management MIS System",
        description: "MIS for a construction company with JWT auth, RBAC, lead management, and MongoDB analytics pipelines.",
        tech: ["FastAPI", "MongoDB", "JWT Auth", "Analytics", "RBAC"],
        type: "Personal"
      }
    ];
  }

  loadSkills() {
    this.skills = {
      "AI & ML": ["Generative AI", "LangChain", "ChromaDB", "RAG", "Embeddings"],
      "Backend": ["Python", "FastAPI", "REST APIs", "JWT Auth", "Pydantic"],
      "Frontend": ["React", "HTML5", "CSS3", "JavaScript", "Tailwind CSS"],
      "Cloud": ["AWS S3", "Docker", "Vercel", "Render", "GitHub"],
      "Databases": ["MongoDB", "PostgreSQL", "Redis"],
      "Tools": ["VS Code", "Claude AI", "Cursor", "Figma", "Copilot"]
    };
  }

  showProjects() {
    const container = this.projectsModal.querySelector(".projects-container");
    container.innerHTML = "";

    this.projects.forEach((project) => {
      const card = document.createElement("div");
      card.className = "project-card";
      card.innerHTML = `
        <div class="project-card-header">
          <h3>${project.title}</h3>
          <span class="project-type">${project.type}</span>
        </div>
        <p class="project-description">${project.description}</p>
        <div class="project-tech">
          ${project.tech.map((t) => `<span class="tech-tag">${t}</span>`).join("")}
        </div>
      `;
      container.appendChild(card);
    });

    this.showModal(this.projectsModal);
  }

  showSkillsVisualization() {
    const container = this.skillsModal.querySelector(".skills-container");
    container.innerHTML = "";

    Object.entries(this.skills).forEach(([category, skills]) => {
      const section = document.createElement("div");
      section.className = "skills-category";
      section.innerHTML = `
        <h3>${category}</h3>
        <div class="skills-list">
          ${skills.map((skill) => `<div class="skill-item"><span class="skill-name">${skill}</span></div>`).join("")}
        </div>
      `;
      container.appendChild(section);
    });

    this.showModal(this.skillsModal);
  }

  showModal(modal) {
    modal.classList.add("active");
    modal.style.display = "flex";
  }

  closeModal(modal) {
    modal.classList.remove("active");
    modal.style.display = "none";
  }

  handleThemeChange(theme) {
    this.currentTheme = theme;
    localStorage.setItem("theme", theme);
    this.terminal.classList.remove("theme-dracula", "theme-solarized", "theme-nord");
    if (theme !== "default") this.terminal.classList.add(`theme-${theme}`);
  }

  wrapWithColor(text, color) {
    return `<span style="color: ${color}">${text}</span>`;
  }

  calculate(expression, outputElement) {
    if (!expression) { this.printToOutput(outputElement, "Usage: calc <expression>  e.g. calc 2 + 2", "error"); return; }
    try {
      const sanitized = expression.replace(/[^0-9+\-*/.() ]/g, "");
      const result = Function(`"use strict"; return (${sanitized})`)();
      this.printToOutput(outputElement, `${expression} = ${result}`, "success");
    } catch {
      this.printToOutput(outputElement, `Invalid expression: ${expression}`, "error");
    }
  }

  startMatrixEffect(outputElement) {
    const chars = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF";
    let count = 0;
    this.matrixInterval = setInterval(() => {
      if (count >= 20) { clearInterval(this.matrixInterval); return; }
      const line = Array.from({ length: 50 }, () => chars[Math.floor(Math.random() * chars.length)]).join(" ");
      this.printToOutput(outputElement, line, "matrix-line");
      count++;
    }, 100);
  }

  stopMatrixEffect() {
    if (this.matrixInterval) { clearInterval(this.matrixInterval); this.matrixInterval = null; }
  }

  initGame() {
    const gameContainer = document.createElement("div");
    gameContainer.id = "game-container";
    gameContainer.style.cssText = "position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:#000;border:3px solid var(--text-color, #ff8c00);z-index:1000;padding:10px;";
    gameContainer.innerHTML = '<div id="snake-canvas"></div><p style="color:var(--text-color,#ff8c00);text-align:center;margin-top:5px;font-size:12px;">Arrow keys to move | Type exit-game to quit</p>';
    document.body.appendChild(gameContainer);
    this.gameActive = true;

    new p5((sketch) => {
      let snake = [{x: 10, y: 10}];
      let dir = {x: 1, y: 0};
      let food = {x: 15, y: 15};
      let score = 0;
      const CELL = 15;
      const COLS = 30;
      const ROWS = 25;

      sketch.setup = () => {
        const canvas = sketch.createCanvas(COLS * CELL, ROWS * CELL);
        canvas.parent("snake-canvas");
        sketch.frameRate(10);
      };

      sketch.draw = () => {
        if (!this.gameActive) { sketch.remove(); return; }
        sketch.background(0);
        sketch.fill(255, 140, 0);
        sketch.noStroke();
        sketch.rect(food.x * CELL, food.y * CELL, CELL - 1, CELL - 1);
        sketch.fill(0, 255, 150);
        snake.forEach(s => sketch.rect(s.x * CELL, s.y * CELL, CELL - 1, CELL - 1));

        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || snake.some(s => s.x === head.x && s.y === head.y)) {
          sketch.fill(255, 0, 0);
          sketch.textSize(20);
          sketch.textAlign(sketch.CENTER);
          sketch.text(`Game Over! Score: ${score}`, sketch.width / 2, sketch.height / 2);
          sketch.noLoop();
          return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score++;
          food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
        } else { snake.pop(); }

        sketch.fill(255, 140, 0);
        sketch.textSize(12);
        sketch.textAlign(sketch.LEFT);
        sketch.text(`Score: ${score}`, 5, 15);
      };

      sketch.keyPressed = () => {
        if (sketch.keyCode === sketch.UP_ARROW    && dir.y === 0) { dir = {x: 0, y: -1}; }
        if (sketch.keyCode === sketch.DOWN_ARROW  && dir.y === 0) { dir = {x: 0, y: 1}; }
        if (sketch.keyCode === sketch.LEFT_ARROW  && dir.x === 0) { dir = {x: -1, y: 0}; }
        if (sketch.keyCode === sketch.RIGHT_ARROW && dir.x === 0) { dir = {x: 1, y: 0}; }
      };
    });
  }

  endGame() {
    this.gameActive = false;
    const gameContainer = document.getElementById("game-container");
    if (gameContainer) gameContainer.remove();
  }
}

// Boot the terminal
const terminalResume = new TerminalResume();
