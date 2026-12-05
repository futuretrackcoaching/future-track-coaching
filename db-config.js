const API_DB_URL = "https://future-track-api.vercel.app/api/db";

function setSessionAdminPin(pin) {
    const clean = String(pin || "").trim();
    if (clean) {
        sessionStorage.setItem("ft_admin_pin", clean);
    } else {
        sessionStorage.removeItem("ft_admin_pin");
    }
}

function getSessionAdminPin() {
    return (sessionStorage.getItem("ft_admin_pin") || "").trim();
}

async function parseApiResponse(response) {
    const rawText = await response.text();
    try {
        return rawText ? JSON.parse(rawText) : {};
    } catch (_) {
        return { error: rawText || `HTTP ${response.status}` };
    }
}

async function verifyAdminPinOnServer(pin) {
    const cleanPin = String(pin || "").trim();
    if (!cleanPin) {
        throw new Error("Admin PIN is required.");
    }

    const response = await fetch(API_DB_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-admin-pin": cleanPin
        },
        body: JSON.stringify({
            action: "verify_admin",
            adminPin: cleanPin
        })
    });

    const data = await parseApiResponse(response);
    if (!response.ok || !data.authorized) {
        throw new Error(data.error || "Invalid PIN");
    }

    setSessionAdminPin(cleanPin);
    return true;
}

async function queryDatabase(queryText, params = []) {
    const pin = getSessionAdminPin();

    const response = await fetch(API_DB_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...(pin ? { "x-admin-pin": pin } : {})
        },
        body: JSON.stringify({
            query: queryText,
            params: Array.isArray(params) ? params : [],
            ...(pin ? { adminPin: pin } : {})
        })
    });

    const data = await parseApiResponse(response);
    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            setSessionAdminPin("");
        }
        throw new Error(data.error || `Request failed (${response.status})`);
    }

    return Array.isArray(data.rows) ? data.rows : [];
}
