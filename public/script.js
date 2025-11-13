const messageInput = document.getElementById("messageInput");
const imageInput = document.getElementById("imageInput");
const history = document.getElementById("history");
const welcomeScreen = document.getElementById("welcomeScreen");
const mainContainer = document.getElementById("mainContainer");
const filePreview = document.getElementById("filePreview");
const fileName = document.getElementById("fileName");
const sendBtn = document.getElementById("sendBtn");

messageInput.addEventListener("keypress", function (e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

messageInput.addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = Math.min(this.scrollHeight, 150) + "px";
});

function handleFileSelect(input) {
  if (input.files && input.files[0]) {
    filePreview.classList.remove("hidden");
    fileName.textContent = input.files[0].name;
    messageInput.placeholder = "Jelaskan gambar ini...";
    messageInput.focus();
  }
}

function clearFile() {
  imageInput.value = "";
  filePreview.classList.add("hidden");
  messageInput.placeholder = "Ketik pesan atau topik yang ingin Anda pelajari...";
}

function scrollToBottom() {
  mainContainer.scrollTo({ top: mainContainer.scrollHeight, behavior: "smooth" });
}

function fillInput(text) {
  messageInput.value = text;
  messageInput.focus();
}

async function sendMessage() {
  const message = messageInput.value.trim();
  const file = imageInput.files[0];

  if (!message && !file) return;

  if (!welcomeScreen.classList.contains("hidden")) {
    welcomeScreen.classList.add("hidden");

    mainContainer.classList.remove("justify-center");
    history.classList.remove("hidden");
    history.classList.add("flex");
  }

  sendBtn.disabled = true;

  let userHtml = `
                <div class="flex justify-end animate-fade-in-up">
                    <div class="bg-[#2d2d3f] text-white rounded-2xl rounded-tr-none py-4 px-6 max-w-[85%] shadow-md border border-white/5">
                        ${file ? `<div class="mb-2 text-sm bg-black/20 p-2 rounded-lg flex items-center gap-2 text-purple-300 border border-purple-500/20"><i class="fa-regular fa-image"></i> Gambar Terlampir</div>` : ""}
                        <p class="text-base md:text-lg leading-relaxed whitespace-pre-wrap font-medium">${message}</p>
                    </div>
                </div>
            `;
  history.insertAdjacentHTML("beforeend", userHtml);
  scrollToBottom();

  messageInput.value = "";
  messageInput.style.height = "auto";

  const formData = new FormData();
  formData.append("message", message);
  if (file) formData.append("image", file);
  clearFile();

  const botBubbleId = "bot-" + Date.now();
  let botHtml = `
                <div class="flex justify-start animate-fade-in-up">
                    <div class="bg-transparent text-gray-200 rounded-2xl rounded-tl-none py-2 max-w-[90%]">
                         <div class="flex items-center gap-2 mb-2">
                            <div class="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold text-white shadow-glow">AI</div>
                            <span class="text-sm text-gray-400 font-medium">Asisten Pribadi</span>
                        </div>
                        <div id="${botBubbleId}" class="text-base md:text-lg leading-relaxed markdown-content pl-10"><div class="dot-flashing mt-2"></div></div>
                    </div>
                </div>
            `;
  history.insertAdjacentHTML("beforeend", botHtml);
  const botTextElement = document.getElementById(botBubbleId);
  scrollToBottom();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      body: formData,
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let isFirstChunk = true;
    let rawText = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const textChunk = decoder.decode(value, { stream: true });

      if (isFirstChunk) {
        botTextElement.innerHTML = "";
        isFirstChunk = false;
      }

      rawText += textChunk;

      botTextElement.innerHTML = marked.parse(rawText);

      scrollToBottom();
    }
  } catch (err) {
    botTextElement.innerHTML = `<span class="text-red-400 bg-red-400/10 px-2 py-1 rounded text-sm"><i class="fa-solid fa-circle-exclamation mr-1"></i> Koneksi gagal. Coba lagi.</span>`;
  } finally {
    sendBtn.disabled = false;
    messageInput.focus();
  }
}
