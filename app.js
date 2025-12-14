const apiKey = "4bfb4f807ce54eedb4955806251312";

const weatherForm = document.getElementById("weatherForm");
const searchBtn = document.getElementById("searchBtn");
const clearBtn = document.getElementById("clearBtn");
const cityNameInp = document.getElementById("cityNameInp");
const cityError = document.getElementById("cityError");
const weatherDisplay = document.getElementById("weatherDisplay");
const forecastContainer = document.getElementById("forecastContainer");

const TEMP_RANGES = {
    SUNNY: { min: 25, max: Infinity, class: "sunny" },
    WARM: { min: 15, max: 24, class: "warm" },
    COLD: { min: -Infinity, max: 14, class: "cold" }
};

function validateCityName(city) {
    const pattern = /^[A-Za-z\s\-',.]{2,50}$/;
    return pattern.test(city);
}

cityNameInp.addEventListener("input", function() {
    const city = this.value.trim();
    const isValid = validateCityName(city);
    
    if (city === "") {
        this.classList.remove("is-invalid", "is-valid");
        cityError.style.display = "none";
    } else if (isValid) {
        this.classList.remove("is-invalid");
        this.classList.add("is-valid");
        cityError.style.display = "none";
    } else {
        this.classList.remove("is-valid");
        this.classList.add("is-invalid");
        cityError.style.display = "block";
    }
});

weatherForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    
    const city = cityNameInp.value.trim();
    
    if (!validateCityName(city)) {
        cityNameInp.classList.add("is-invalid");
        cityError.style.display = "block";
        cityNameInp.focus();
        return;
    }
    
    await getWeather(city);
});

clearBtn.addEventListener("click", function() {
    cityNameInp.value = "";
    cityNameInp.classList.remove("is-invalid", "is-valid");
    cityError.style.display = "none";
    resetDisplay();
});

function resetDisplay() {
    weatherDisplay.innerHTML = `
        <div class="weather-placeholder">
            <div class="text-center py-4">
                <i class="fas fa-cloud-sun fa-3x mb-3"></i>
                <p>Enter a city name to see current weather</p>
            </div>
        </div>
    `;
    
    forecastContainer.innerHTML = `
        <div class="forecast-placeholder">
            Forecast will appear here after search
        </div>
    `;
}

async function getWeather(cityName) {
    weatherDisplay.innerHTML = `
        <div class="text-center py-5">
            <div class="spinner-border text-light" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
            <p class="mt-3">Fetching weather data for ${cityName}...</p>
        </div>
    `;
    
    try {
        const url = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${cityName}&days=1&aqi=no&alerts=no`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error?.message || 
                               response.status === 400 ? "City not found. Please check the spelling." : 
                               response.status === 401 ? "Invalid API key. Please check your API key." : 
                               response.status === 403 ? "Access forbidden. Check your API key permissions." : 
                               `Server error: ${response.status}`;
            throw new Error(errorMessage);
        }
        
        const data = await response.json();
        
        if (!data || !data.current || !data.location) {
            throw new Error("Invalid data received from weather service");
        }
        
        updateWeatherDisplay(data);
        
        if (data.forecast && data.forecast.forecastday && data.forecast.forecastday[0]) {
            updateForecastDisplay(data.forecast.forecastday[0].hour);
        } else {
            updateForecastDisplay([]);
        }
        
    } catch (error) {
        console.error("Error fetching weather:", error);
        showError(error.message || "Unable to fetch weather data. Please try again.");
    }
}

function updateWeatherDisplay(data) {
    const current = data.current;
    const location = data.location;
    
    let localTime = "N/A";
    try {
        localTime = new Date(location.localtime).toLocaleString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (e) {
        localTime = location.localtime || "N/A";
    }
    
    const weatherIcon = current.condition && current.condition.icon 
        ? `https:${current.condition.icon}`
        : '';
    
    const conditionText = current.condition && current.condition.text 
        ? current.condition.text 
        : 'N/A';
    
    weatherDisplay.innerHTML = `
        <div class="weather-info">
            <div class="d-flex justify-content-between align-items-start mb-3">
                <div>
                    <h2 class="mb-1">${location.name || 'Unknown'}, ${location.country || 'N/A'}</h2>
                    <p class="text-muted mb-0">${localTime}</p>
                </div>
                ${weatherIcon ? `
                <div class="text-end">
                    <img src="${weatherIcon}" alt="${conditionText}" 
                         class="weather-icon" style="width: 64px; height: 64px;">
                    <p class="mb-0">${conditionText}</p>
                </div>
                ` : ''}
            </div>
            
            <div class="temperature-display">
                ${current.temp_c !== undefined ? current.temp_c + '°C' : 'N/A'}
            </div>
            
            <div class="weather-details">
                <div class="detail-item">
                    <div class="detail-label">
                        <i class="fas fa-tint me-1"></i>Humidity
                    </div>
                    <div class="detail-value">
                        ${current.humidity !== undefined ? current.humidity + '%' : 'N/A'}
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">
                        <i class="fas fa-wind me-1"></i>Wind Speed
                    </div>
                    <div class="detail-value">
                        ${current.wind_kph !== undefined ? current.wind_kph + ' km/h' : 'N/A'}
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">
                        <i class="fas fa-temperature-high me-1"></i>Feels Like
                    </div>
                    <div class="detail-value">
                        ${current.feelslike_c !== undefined ? current.feelslike_c + '°C' : 'N/A'}
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">
                        <i class="fas fa-compress-alt me-1"></i>Pressure
                    </div>
                    <div class="detail-value">
                        ${current.pressure_mb !== undefined ? current.pressure_mb + ' hPa' : 'N/A'}
                    </div>
                </div>
            </div>
        </div>
    `;
}

function updateForecastDisplay(hourlyData) {
    if (!hourlyData || hourlyData.length === 0) {
        forecastContainer.innerHTML = `
            <div class="forecast-placeholder">
                <i class="fas fa-info-circle fa-2x mb-3"></i>
                <p>Hourly forecast data is currently unavailable</p>
                <small class="text-muted">Try searching for a different city</small>
            </div>
        `;
        return;
    }

    const currentHour = new Date().getHours();
    const next12Hours = hourlyData.slice(currentHour, currentHour + 12);
    
    if (next12Hours.length === 0) {
        forecastContainer.innerHTML = `
            <div class="forecast-placeholder">
                <p>No forecast data available for the next 12 hours</p>
            </div>
        `;
        return;
    }
    
    let forecastHTML = "";
    
    next12Hours.forEach(hour => {
        let hourTime = "N/A";
        try {
            hourTime = new Date(hour.time).toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
            });
        } catch (e) {
            hourTime = hour.time ? hour.time.split(' ')[1] || 'N/A' : 'N/A';
        }
        
        let tempClass = "";
        if (hour.temp_c >= 25) tempClass = "sunny";
        else if (hour.temp_c >= 15) tempClass = "warm";
        else tempClass = "cold";
        
        forecastHTML += `
            <div class="forecast-card ${tempClass}">
                <div class="forecast-time">${hourTime}</div>
                ${hour.condition && hour.condition.icon ? 
                    `<img src="https:${hour.condition.icon}" alt="${hour.condition.text || 'weather'}" 
                         style="width: 30px; height: 30px; margin: 0.5rem 0;">` : 
                    '<div style="width: 30px; height: 30px; margin: 0.5rem 0;"></div>'
                }
                <div class="forecast-temp">${hour.temp_c !== undefined ? hour.temp_c + '°C' : 'N/A'}</div>
                <div class="forecast-condition" style="font-size: 0.7rem; color: rgba(223, 208, 184, 0.8);">
                    ${hour.condition && hour.condition.text ? hour.condition.text : ''}
                </div>
            </div>
        `;
    });
    
    forecastContainer.innerHTML = forecastHTML;
}

function showError(message) {
    weatherDisplay.innerHTML = `
        <div class="alert alert-danger glass-card" role="alert">
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Error:</strong> ${message}
            <div class="mt-2">
                <small>Common issues:</small>
                <ul class="mb-0 ps-3">
                    <li>Check city name spelling</li>
                    <li>Check your internet connection</li>
                    <li>API key might be invalid or expired</li>
                </ul>
            </div>
        </div>
    `;
    
    forecastContainer.innerHTML = `
        <div class="forecast-placeholder">
            <i class="fas fa-exclamation-triangle fa-2x mb-3"></i>
            <p>Forecast unavailable due to error</p>
        </div>
    `;
}

cityNameInp.addEventListener("keypress", function(e) {
    if (e.key === "Enter") {
        e.preventDefault();
        weatherForm.dispatchEvent(new Event('submit'));
    }
});