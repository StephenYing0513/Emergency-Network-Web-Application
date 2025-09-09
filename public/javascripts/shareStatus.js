
    document.querySelector("form").addEventListener("submit", async function (e) {
        e.preventDefault();

        const status = document.querySelector("#status").value;

        try {
            const response = await fetch("/update-status", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status })
            });

            const data = await response.json();

            if (data.redirect) {
                setTimeout(() => {
                    window.location.href = data.redirect;
                }, 50);
            } else {
                console.error("error occured");
            }
        } catch (error) {
            console.error("error:", error);
        }
    });

