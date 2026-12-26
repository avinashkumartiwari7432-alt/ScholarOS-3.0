
document.addEventListener("DOMContentLoaded", () => {

    const chatForm = document.getElementById("chat-form");
    const input = document.getElementById("user-message");
    const chatBox = document.getElementById("chat-box");
    const sendButton = document.getElementById("send-button");
    const status = document.getElementById("ai-status");

    // =====================================
    // CONVERSATION MEMORY
    // =====================================

    let conversationHistory = [];

    // =====================================
    // FLASH MESSAGES
    // =====================================

    document.querySelectorAll(".flash-close").forEach(button => {

        button.addEventListener("click", () => {
            button.parentElement.remove();
        });

    });

    // =====================================
    // SUGGESTED PROMPTS
    // =====================================

    document.querySelectorAll("[data-prompt]").forEach(button => {

        button.addEventListener("click", () => {

            input.value = button.dataset.prompt;
            input.focus();

        });

    });

    // =====================================
    // NAVIGATION
    // =====================================

    document.querySelectorAll(".side-nav a").forEach(link => {

        link.addEventListener("click", () => {

            document.querySelectorAll(".side-nav a")
                .forEach(item => item.classList.remove("active"));

            link.classList.add("active");

        });

    });

    // =====================================
    // ADD CHAT MESSAGE
    // =====================================

    function addMessage(message, sender) {

        const node = document.createElement("div");

        node.className =
            sender === "user" ? "user-message" : "bot-message";

        node.textContent = message;

        chatBox.appendChild(node);

        chatBox.scrollTop = chatBox.scrollHeight;

        return node;

    }

    // =====================================
    // STREAMING AI RESPONSE
    // =====================================

    if (chatForm) {

        chatForm.addEventListener("submit", async event => {

            event.preventDefault();

            const message = input.value.trim();

            if (!message || sendButton.disabled) return;

            // Display user message

            addMessage(message, "user");

            input.value = "";

            sendButton.disabled = true;
            sendButton.textContent = "Thinking...";

            status.textContent = "ScholarOS AI is thinking...";

            // Create AI response container

            const thinking = addMessage("", "bot");

            thinking.textContent = "Thinking...";

            let answer = "";

            try {

                const response = await fetch("/ask-ai", {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        message: message,

                        history: conversationHistory

                    })

                });

                if (!response.ok) {

                    let errorMessage = "AI request failed.";

                    try {

                        const errorData = await response.json();

                        errorMessage =
                            errorData.error || errorMessage;

                    } catch (_) {}

                    throw new Error(errorMessage);

                }

                if (!response.body) {
                    throw new Error("Streaming is not supported by this browser.");
                }

                // Read streaming response

                const reader = response.body.getReader();

                const decoder = new TextDecoder();

                let buffer = "";

                thinking.textContent = "";

                status.textContent = "ScholarOS AI is responding...";

                while (true) {

                    const { value, done } = await reader.read();

                    if (done) break;

                    buffer += decoder.decode(value, {
                        stream: true
                    });

                    const events = buffer.split("\n\n");

                    buffer = events.pop();

                    for (const eventText of events) {

                        const line = eventText
                            .split("\n")
                            .find(line => line.startsWith("data: "));

                        if (!line) continue;

                        const content = line.substring(6).trim();

                        if (content === "[DONE]") {
                            continue;
                        }

                        let data;

                        try {

                            data = JSON.parse(content);

                        } catch (_) {

                            continue;

                        }

                        if (data.error) {
                            throw new Error(data.error);
                        }

                        if (data.token) {

                            answer += data.token;

                            thinking.textContent = answer;

                            chatBox.scrollTop =
                                chatBox.scrollHeight;

                        }

                    }

                }

                // Check for remaining buffered event

                if (buffer.trim()) {

                    const line = buffer
                        .split("\n")
                        .find(line => line.startsWith("data: "));

                    if (line) {

                        const content = line.substring(6).trim();

                        if (content !== "[DONE]") {

                            try {

                                const data = JSON.parse(content);

                                if (data.error) {
                                    throw new Error(data.error);
                                }

                                if (data.token) {
                                    answer += data.token;
                                    thinking.textContent = answer;
                                }

                            } catch (error) {

                                if (error.message &&
                                    error.message !== "Unexpected end of JSON input") {
                                    throw error;
                                }

                            }

                        }

                    }

                }

                if (!answer.trim()) {
                    throw new Error("The AI returned an empty response.");
                }

                // Save conversation

                conversationHistory.push({

                    role: "user",
                    content: message

                });

                conversationHistory.push({

                    role: "assistant",
                    content: answer

                });

                // Keep recent conversation

                conversationHistory =
                    conversationHistory.slice(-12);

                status.textContent = "ScholarOS AI · Ready";

            }

            catch (error) {

                thinking.textContent =
                    error.message || "Unable to connect to AI.";

                status.textContent =
                    "AI connection issue · Check Ollama";

            }

            finally {

                sendButton.disabled = false;

                sendButton.textContent = "Send ↗";

                input.focus();

                chatBox.scrollTop =
                    chatBox.scrollHeight;

            }

        });

    }

    // =====================================
    // CHART.JS
    // =====================================

    if (window.Chart && window.SCHOLAROS_CHARTS) {

        const data = window.SCHOLAROS_CHARTS;

        // WEEKLY STUDY CHART

        const weekly =
            document.getElementById("weeklyChart");

        if (weekly) {

            new Chart(weekly, {

                type: "bar",

                data: {

                    labels: data.labels,

                    datasets: [{

                        label: "Minutes studied",

                        data: data.values,

                        backgroundColor: "rgba(105, 91, 232, .78)",

                        borderRadius: 7,

                        maxBarThickness: 34

                    }]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    plugins: {

                        legend: {
                            display: false
                        }

                    },

                    scales: {

                        x: {

                            grid: {
                                display: false
                            }

                        },

                        y: {

                            beginAtZero: true,

                            ticks: {
                                precision: 0
                            }

                        }

                    }

                }

            });

        }

        // SUBJECT STUDY CHART

        const subject =
            document.getElementById("subjectChart");

        if (subject && data.subjectLabels.length) {

            new Chart(subject, {

                type: "doughnut",

                data: {

                    labels: data.subjectLabels,

                    datasets: [{

                        data: data.subjectValues,

                        backgroundColor: [

                            "#6659e8",
                            "#2d9cdb",
                            "#25b889",
                            "#f2a64a",
                            "#d66ac0",
                            "#8290a8"

                        ],

                        borderWidth: 0,

                        hoverOffset: 5

                    }]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    cutout: "68%"

                }

            });

        }

    }

});
