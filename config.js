const CONFIG = {
    // Replace with your actual Published CSV URL
    BASE_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQDtgfekQMFcgM54hlEfdxQ64E1LFHxaTrqtKSMEESEagmO8-FY_UpOu4hzZamJlfviv-yOct1Wrbxx/pub?output=csv",
    
    // Sheet GIDs (found at the end of the URL when switching tabs in Sheets)
    GIDS: {
        MAIN_BOOKS: "0",
        READLIST: "294473504" 
    },

    // EmailJS Configuration
    EMAILJS: {
        PUBLIC_KEY: "UFj38gwbmlz4eqVpC",
        SERVICE_ID: "service_tz1g2pt",
        TEMPLATE_ID: "template_jt9i0et"
    },

    // UI Settings
    BOOKS_PER_PAGE: 12
};

export default CONFIG;