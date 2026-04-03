const tryCatch = (handler) => {
    return async (req, res, next) => {
        try {
            await handler(req, res, next);
        } catch (error) {
                console.log("FULL ERROR 👉", error);
    console.log("STACK 👉", error.stack);
            res.status(500).json({ message: error.message });
        }
    };
};

export default tryCatch;
