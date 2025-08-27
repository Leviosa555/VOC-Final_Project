const WMO_CODES = {
  0: { label: 'Clear sky', type: 'clear' },
  1: { label: 'Mainly clear', type: 'partly' },
  2: { label: 'Partly cloudy', type: 'partly' },
  3: { label: 'Overcast', type: 'cloudy' },
  45: { label: 'Fog', type: 'fog' },
  48: { label: 'Depositing rime fog', type: 'fog' },
  51: { label: 'Light drizzle', type: 'drizzle' },
  53: { label: 'Moderate drizzle', type: 'drizzle' },
  55: { label: 'Dense drizzle', type: 'drizzle' },
  56: { label: 'Light freezing drizzle', type: 'drizzle' },
  57: { label: 'Dense freezing drizzle', type: 'drizzle' },
  61: { label: 'Slight rain', type: 'rain' },
  63: { label: 'Moderate rain', type: 'rain' },
  65: { label: 'Heavy rain', type: 'rain' },
  66: { label: 'Light freezing rain', type: 'rain' },
  67: { label: 'Heavy freezing rain', type: 'rain' },
  71: { label: 'Slight snow fall', type: 'snow' },
  73: { label: 'Moderate snow fall', type: 'snow' },
  75: { label: 'Heavy snow fall', type: 'snow' },
  77: { label: 'Snow grains', type: 'snow' },
  80: { label: 'Slight rain showers', type: 'rain' },
  81: { label: 'Moderate rain showers', type: 'rain' },
  82: { label: 'Violent rain showers', type: 'rain' },
  85: { label: 'Slight snow showers', type: 'snow' },
  86: { label: 'Heavy snow showers', type: 'snow' },
  95: { label: 'Thunderstorm', type: 'storm' },
  96: { label: 'Thunderstorm with slight hail', type: 'storm' },
  99: { label: 'Thunderstorm with heavy hail', type: 'storm' }
};

class AuroraWeather {
  constructor() {
    this.$ = (selector) => document.querySelector(selector);
    this.$$ = (selector) => document.querySelectorAll(selector);
    
    this.elements = this.initElements();
    this.state = this.initState();

    this.iconObserver = null;
    this.iconSizeInterval = null;
    this.globalObserver = null;
    
    this.init();
  }

  initElements() {
    return {
      loading: this.$('#loading-overlay'),
      loadingText: this.$('#loading-text'),
      
      searchForm: this.$('#search-form'),
      searchInput: this.$('#search-input'),
      autocomplete: this.$('#autocomplete'),
      btnGeolocate: this.$('#btn-geolocate'),
      btnTheme: this.$('#btn-theme'),
      btnVoice: this.$('#btn-voice'),
      currentIcon: this.$('#current-icon'),
      currentTemp: this.$('#current-temp'),
      tempHigh: this.$('#temp-high'),
      tempLow: this.$('#temp-low'),
      currentDesc: this.$('#current-desc'),
      weatherSubtitle: this.$('#weather-subtitle'),
      placeName: this.$('#place-name'),
      placeMeta: this.$('#place-meta'),
      statusIndicator: this.$('#status-indicator'),
      lastUpdated: this.$('#last-updated'),
      
      aiThinking: this.$('#ai-thinking'),
      aiSuggestion: this.$('#ai-suggestion'),
      clothingSuggestion: this.$('#clothing-suggestion'),
      activitySuggestion: this.$('#activity-suggestion'),
      
      metricFeels: this.$('#metric-feels'),
      metricHumidity: this.$('#metric-humidity'),
      metricWind: this.$('#metric-wind'),
      metricUv: this.$('#metric-uv'),
      metricPressure: this.$('#metric-pressure'),
      metricVisibility: this.$('#metric-visibility'),
  
      feelsBar: this.$('#feels-bar'),
      humidityDrop: this.$('#humidity-drop'),
      windArrow: this.$('#wind-arrow'),
      uvIndicator: this.$('#uv-indicator'),
      pressureNeedle: this.$('#pressure-needle'),
      visibilityLine: this.$('#visibility-line'),

      hourlyCanvas: this.$('#hourly-canvas'),
      chartTooltip: this.$('#chart-tooltip'),
      sunPosition: this.$('#sun-position'),
      sunriseTime: this.$('#sunrise-time'),
      sunsetTime: this.$('#sunset-time'),
      moonVisual: this.$('#moon-visual'),
      moonPhaseName: this.$('#moon-phase-name'),
      moonIllumination: this.$('#moon-illumination'),
      
      forecast: this.$('#forecast'),
      favorites: this.$('#favorites'),
      btnSaveFav: this.$('#btn-save-fav'),

      weatherBg: this.$('#weather-bg'),
      particles: this.$('#particles')
    };
  }

  initState() {
    return {
      currentPlace: null,
      weatherData: null,
      theme: localStorage.getItem('theme') || 'dark',
      favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
      units: 'metric',
      isLoading: false,
      lastUpdate: null,
      chartData: null,
      searchTimeout: null
    };
  }

  async init() {
    console.log('🚀 Initializing Aurora Weather Dashboard...');
    
    this.currentChartType = 'temperature';
    
    this.setupEventDelegation();
    
    this.setupEventListeners();
    this.initTheme();
    this.loadFavorites();
    this.setupIconSizeWatcher();
    
    const lastPlace = localStorage.getItem('lastPlace');
    if (lastPlace) {
      try {
        this.state.currentPlace = JSON.parse(lastPlace);
        await this.fetchWeather();
      } catch (error) {
        console.error('Error loading last place:', error);
        await this.setDefaultLocation();
      }
    } else {
      await this.setDefaultLocation();
    }
    
    this.startBackgroundUpdates();
    
    setTimeout(() => {
      this.setInitialButtonStates();
    }, 1000);
    
    console.log('✅ Aurora Weather Dashboard initialized successfully!');
  }

  setupEventDelegation() {
    console.log('🔧 Setting up button event delegation...');
  
    document.body.addEventListener('click', (event) => {
      const target = event.target;
      const targetClasses = target.classList;
  
      if (targetClasses.contains('chart-btn')) {
        event.preventDefault();
        event.stopPropagation();
        
        const chartType = target.getAttribute('data-type');
        console.log('📊 Chart button clicked:', chartType);
        

        this.$$('.chart-btn').forEach(btn => btn.classList.remove('active'));
        target.classList.add('active');
  
        this.currentChartType = chartType;
        this.updateChartTitle(chartType);
        

        setTimeout(() => {
          this.renderHourlyChart();
        }, 100);
        
        localStorage.setItem('chartType', chartType);
        
        this.showNotification(`Switched to ${chartType} chart`, 'success');
      }
      
      if (targetClasses.contains('view-btn')) {
        event.preventDefault();
        event.stopPropagation();
        
        const viewType = target.getAttribute('data-view');
        console.log('👁️ View button clicked:', viewType);
     
        this.$$('.view-btn').forEach(btn => btn.classList.remove('active'));
        target.classList.add('active');
        
  
        const forecastContainer = this.elements.forecast;
        if (forecastContainer) {
          forecastContainer.className = `forecast-container ${viewType}-view`;
        }
   
        localStorage.setItem('forecastView', viewType);
        
        this.showNotification(`Switched to ${viewType} view`, 'success');
      }
    });
    
    console.log('✅ Event delegation setup complete!');
  }

  setInitialButtonStates() {
    console.log('🎯 Setting initial button states...');
    
    const savedChartType = localStorage.getItem('chartType') || 'temperature';
    this.currentChartType = savedChartType;
    
    const chartButton = this.$(`[data-type="${savedChartType}"]`);
    if (chartButton) {
      this.$$('.chart-btn').forEach(btn => btn.classList.remove('active'));
      chartButton.classList.add('active');
      this.updateChartTitle(savedChartType);
      console.log('📊 Set active chart button:', savedChartType);
    }
    
    const savedView = localStorage.getItem('forecastView') || 'card';
    const viewButton = this.$(`[data-view="${savedView}"]`);
    if (viewButton) {
      this.$$('.view-btn').forEach(btn => btn.classList.remove('active'));
      viewButton.classList.add('active');
      
      const forecastContainer = this.elements.forecast;
      if (forecastContainer) {
        forecastContainer.className = `forecast-container ${savedView}-view`;
      }
      console.log('👁️ Set active view button:', savedView);
    }
    
    console.log('✅ Initial button states configured!');
  }

  updateChartTitle(chartType) {
    const titles = {
      temperature: '📈 24-Hour Temperature Forecast',
      precipitation: '🌧️ 24-Hour Precipitation Forecast',
      wind: '💨 24-Hour Wind Speed Forecast'
    };
    
    const headerElement = this.$('.hourly-section .section-header h3');
    if (headerElement) {
      headerElement.textContent = titles[chartType] || titles.temperature;
    }
  }

  forceIconSizePersistent() {
    const selectors = [
      '.weather-icon',
      '.sun-icon', 
      '.moon-icon',
      '.partly-sunny',
      '.partly-cloudy-night',
      '.cloudy-icon',
      '.rain-icon',
      '.snow-icon',
      '.storm-icon',
      '.fog-icon',
      '.default-icon',
      '#current-icon > div',
      '#current-icon div div',
      '#current-icon *'
    ];

    selectors.forEach(selector => {
      const elements = this.$$(selector);
      elements.forEach(element => {
        element.style.setProperty('font-size', '10rem', 'important');
        element.style.setProperty('line-height', '1', 'important');
        element.style.setProperty('width', '100%', 'important');
        element.style.setProperty('height', '100%', 'important');
        element.style.setProperty('display', 'flex', 'important');
        element.style.setProperty('align-items', 'center', 'important');
        element.style.setProperty('justify-content', 'center', 'important');
        element.style.setProperty('min-height', '10rem', 'important');
        element.style.setProperty('min-width', '10rem', 'important');
      });
    });

    const weatherVisual = this.$('.weather-visual');
    if (weatherVisual) {
      weatherVisual.style.setProperty('width', '280px', 'important');
      weatherVisual.style.setProperty('height', '280px', 'important');
      weatherVisual.style.setProperty('min-width', '280px', 'important');
      weatherVisual.style.setProperty('min-height', '280px', 'important');
    }

    const mainIcon = this.$('.main-icon');
    if (mainIcon) {
      mainIcon.style.setProperty('width', '240px', 'important');
      mainIcon.style.setProperty('height', '240px', 'important');
      mainIcon.style.setProperty('min-width', '240px', 'important');
      mainIcon.style.setProperty('min-height', '240px', 'important');
    }

    const tempElement = this.$('#current-temp');
    if (tempElement) {
      tempElement.style.setProperty('font-size', '6rem', 'important');
      tempElement.style.setProperty('font-weight', '800', 'important');
      tempElement.style.setProperty('line-height', '0.9', 'important');
    }
  }

  setupIconSizeWatcher() {
    const targetNode = this.elements.currentIcon;
    if (!targetNode) return;

    this.iconObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' || mutation.type === 'attributes') {
          setTimeout(() => {
            this.forceIconSizePersistent();
          }, 10);
        }
      });
    });

    this.iconObserver.observe(targetNode, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    });

    this.globalObserver = new MutationObserver(() => {
      this.forceIconSizePersistent();
    });

    this.globalObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  setupEventListeners() {

    this.elements.searchForm.addEventListener('submit', this.handleSearch.bind(this));
    this.elements.searchInput.addEventListener('input', this.handleSearchInput.bind(this));
    
 
    this.elements.btnGeolocate.addEventListener('click', this.handleGeolocation.bind(this));
    this.elements.btnTheme.addEventListener('click', this.toggleTheme.bind(this));
    this.elements.btnVoice.addEventListener('click', this.handleVoiceSearch.bind(this));
    this.elements.btnSaveFav.addEventListener('click', this.saveFavorite.bind(this));
    
    document.addEventListener('click', this.handleGlobalClick.bind(this));
    window.addEventListener('resize', this.handleResize.bind(this));
    
    this.elements.hourlyCanvas.addEventListener('mousemove', this.handleChartHover.bind(this));
    this.elements.hourlyCanvas.addEventListener('mouseleave', this.hideChartTooltip.bind(this));
    
    this.addRippleEffects();
  }

  addRippleEffects() {
    const buttons = this.$$('.gradient-btn, .action-btn');
    buttons.forEach(button => {
      button.addEventListener('click', (e) => {
        const ripple = button.querySelector('.btn-ripple');
        if (ripple) {
          const rect = button.getBoundingClientRect();
          const size = Math.max(rect.width, rect.height);
          const x = e.clientX - rect.left - size / 2;
          const y = e.clientY - rect.top - size / 2;
          
          ripple.style.width = ripple.style.height = size + 'px';
          ripple.style.left = x + 'px';
          ripple.style.top = y + 'px';
          ripple.classList.add('active');
          
          setTimeout(() => ripple.classList.remove('active'), 600);
        }
      });
    });
  }

  async handleSearch(e) {
    e.preventDefault();
    const query = this.elements.searchInput.value.trim();
    if (!query) return;

    this.showLoading('Searching for location...');
    
    try {
      const results = await this.geocodeLocation(query);
      if (results.length > 0) {
        await this.setLocation(results[0]);
        this.elements.autocomplete.classList.remove('show');
        this.elements.searchInput.value = `${results[0].name}${results[0].admin ? ', ' + results[0].admin : ''}`;
      } else {
        this.showNotification('Location not found. Please try a different search.', 'error');
      }
    } catch (error) {
      this.showNotification('Search failed. Please try again.', 'error');
      console.error('Search error:', error);
    } finally {
      this.hideLoading();
    }
  }

  handleSearchInput(e) {
    const query = e.target.value.trim();
    
    if (this.state.searchTimeout) {
      clearTimeout(this.state.searchTimeout);
    }
    
    if (query.length < 2) {
      this.elements.autocomplete.classList.remove('show');
      return;
    }

    this.state.searchTimeout = setTimeout(async () => {
      try {
        const results = await this.geocodeLocation(query, 5);
        this.populateAutocomplete(results);
      } catch (error) {
        console.error('Autocomplete error:', error);
      }
    }, 300);
  }

  async geocodeLocation(query, limit = 1) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=${limit}&language=en&format=json`;
    
    try {
      const response = await this.fetchWithRetry(url);
      const data = await response.json();
      
      return (data.results || []).map(result => ({
        name: result.name,
        country: result.country_code || result.country || '',
        admin: result.admin1 || '',
        lat: result.latitude,
        lon: result.longitude,
        timezone: result.timezone
      }));
    } catch (error) {
      console.error('Geocoding error:', error);
      throw new Error('Failed to search for location. Please check your internet connection.');
    }
  }

  populateAutocomplete(results) {
    this.elements.autocomplete.innerHTML = '';
    
    if (results.length === 0) {
      this.elements.autocomplete.classList.remove('show');
      return;
    }

    results.forEach(result => {
      const li = document.createElement('li');
      li.innerHTML = `
        <div>
          <strong>${result.name}</strong>
          ${result.admin ? `, ${result.admin}` : ''}
        </div>
        <div style="font-size: 0.9rem; color: var(--text-muted);">${result.country}</div>
      `;
      
      li.addEventListener('click', async () => {
        await this.setLocation(result);
        this.elements.autocomplete.classList.remove('show');
        this.elements.searchInput.value = `${result.name}${result.admin ? ', ' + result.admin : ''}`;
      });
      
      this.elements.autocomplete.appendChild(li);
    });

    this.elements.autocomplete.classList.add('show');
  }

  async handleGeolocation() {
    if (!navigator.geolocation) {
      this.showNotification('Geolocation is not supported by your browser.', 'error');
      return;
    }
  
    this.showLoading('Getting your location...');
  
    const options = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 600000
    };
  
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, options);
      });
  
      const { latitude, longitude } = position.coords;
      console.log('Got coordinates:', latitude, longitude);
  
      const basicLocation = {
        name: 'My Location',
        country: '',
        admin: '',
        lat: latitude,
        lon: longitude,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      };
  
      try {
        this.elements.loadingText.textContent = 'Finding location name...';
        
        const response = await Promise.race([
          fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 8000))
        ]);
        
        if (response.ok) {
          const data = await response.json();
          const result = data.results?.[0];
          
          if (result) {
            basicLocation.name = result.name || 'My Location';
            basicLocation.country = result.country_code || result.country || '';
            basicLocation.admin = result.admin1 || '';
            basicLocation.timezone = result.timezone || basicLocation.timezone;
          }
        }
      } catch (geoError) {
        console.log('Reverse geocoding failed, using coordinates only:', geoError);
      }
  
      await this.setLocation(basicLocation);
      this.showNotification(`Weather loaded for your location: ${basicLocation.name}`, 'success');
  
    } catch (error) {
      console.error('Geolocation error:', error);
      
      let errorMessage = 'Unable to get your location. ';
      let actionMessage = 'Please search for your city manually.';
      
      switch (error.code) {
        case 1:
          errorMessage = 'Location access denied. ';
          actionMessage = 'Please enable location permissions and try again.';
          break;
        case 2:
          errorMessage = 'Location unavailable. ';
          actionMessage = 'Please check your internet connection.';
          break;
        case 3:
          errorMessage = 'Location request timed out. ';
          actionMessage = 'Please try again or search manually.';
          break;
      }
      
      this.showNotification(errorMessage + actionMessage, 'error');
    } finally {
      this.hideLoading();
    }
  }
  
  async fetchWithRetry(url, options = {}, maxRetries = 2) {
    let lastError;
    
    for (let i = 0; i <= maxRetries; i++) {
      try {
        const response = await fetch(url, {
          ...options,
          timeout: 10000
        });
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        return response;
      } catch (error) {
        lastError = error;
        
        if (i < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 1000));
          console.log(`Retrying API call... Attempt ${i + 2}/${maxRetries + 1}`);
        }
      }
    }
    
    throw lastError;
  }

  async setLocation(location) {
    this.state.currentPlace = location;
    localStorage.setItem('lastPlace', JSON.stringify(location));
    await this.fetchWeather();
  }

  async setDefaultLocation() {
    const defaultLocation = {
      name: 'New York',
      country: 'US',
      admin: 'New York',
      lat: 40.7128,
      lon: -74.0060,
      timezone: 'America/New_York'
    };
    
    await this.setLocation(defaultLocation);
  }

  async fetchWeather() {
    if (!this.state.currentPlace) return;

    this.showLoading('Fetching weather data...');
    
    try {
      const { lat, lon } = this.state.currentPlace;
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      
      url.searchParams.set('latitude', lat);
      url.searchParams.set('longitude', lon);
      url.searchParams.set('current', 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code,is_day,surface_pressure,visibility');
      url.searchParams.set('hourly', 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,relative_humidity_2m,precipitation');
      url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,wind_speed_10m_max');
      url.searchParams.set('timezone', 'auto');

      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error('Weather fetch failed');
      }
      
      const data = await response.json();
      
      this.state.weatherData = data;
      this.state.lastUpdate = new Date();
      
      await this.renderAll();
      this.generateAIInsights();
      
    } catch (error) {
      this.showNotification('Failed to fetch weather data. Please try again.', 'error');
      console.error('Weather fetch error:', error);
    } finally {
      this.hideLoading();
    }
  }

  async renderAll() {
    this.renderCurrentWeather();
    this.renderMetrics();
    this.renderForecast();
    this.renderSunMoon();
    this.updateLocationDisplay();
    
    setTimeout(() => {
      this.renderHourlyChart();
    }, 100);
  }

  renderCurrentWeather() {
    const { current, daily } = this.state.weatherData;
    const weatherInfo = WMO_CODES[current.weather_code] || { label: 'Unknown', type: 'cloudy' };

    this.animateNumberChange(this.elements.currentTemp, Math.round(current.temperature_2m), '°');
    
    if (daily?.temperature_2m_max?.[0] !== undefined) {
      this.elements.tempHigh.textContent = Math.round(daily.temperature_2m_max[0]) + '°';
    }
    
    if (daily?.temperature_2m_min?.[0] !== undefined) {
      this.elements.tempLow.textContent = Math.round(daily.temperature_2m_min[0]) + '°';
    }
 
    this.elements.currentDesc.textContent = weatherInfo.label;
    this.elements.weatherSubtitle.textContent = this.generateWeatherSubtitle(current);

    this.elements.currentIcon.innerHTML = this.createWeatherIcon(
      weatherInfo.type, 
      current.is_day,
      current.weather_code
    );
  
    this.forceIconSizePersistent();
    
    const intervals = [10, 50, 100, 200, 500, 1000];
    intervals.forEach(delay => {
      setTimeout(() => {
        this.forceIconSizePersistent();
      }, delay);
    });
    
    if (this.iconSizeInterval) {
      clearInterval(this.iconSizeInterval);
    }
    
    this.iconSizeInterval = setInterval(() => {
      this.forceIconSizePersistent();
    }, 2000);
  }

  renderMetrics() {
    const { current, daily } = this.state.weatherData;
  
    const feelsLike = Math.round(current.apparent_temperature);
    this.elements.metricFeels.textContent = feelsLike + '°';
    this.animateMetricBar(this.elements.feelsBar, this.getComfortLevel(feelsLike));

    const humidity = Math.round(current.relative_humidity_2m);
    this.elements.metricHumidity.textContent = humidity + '%';
    this.animateWaterDrop(humidity);
 
    const windSpeed = Math.round(current.wind_speed_10m);
    const windDirection = current.wind_direction_10m || 0;
    this.elements.metricWind.textContent = windSpeed + ' km/h';
    this.animateWindArrow(windDirection);
    
    const uvIndex = daily?.uv_index_max?.[0];
    this.elements.metricUv.textContent = uvIndex ? uvIndex.toFixed(1) : '--';
    this.animateUVIndicator(uvIndex || 0);
    
    const pressure = Math.round(current.surface_pressure || 1013);
    this.elements.metricPressure.textContent = pressure + ' hPa';
    this.animatePressureGauge(pressure);
    
    const visibility = Math.round((current.visibility || 10000) / 1000);
    this.elements.metricVisibility.textContent = visibility + ' km';
    this.animateVisibilityLine(visibility);
  }

  renderHourlyChart() {
    const canvas = this.elements.hourlyCanvas;
    if (!canvas) {
      console.error('Canvas element not found');
      return;
    }

    const ctx = canvas.getContext('2d');
    const { hourly, current } = this.state.weatherData;
    
    if (!hourly || !current) {
      console.log('No weather data available for chart');
      return;
    }
    
    canvas.style.display = 'block';
    canvas.style.opacity = '1';
    
    const container = canvas.parentElement;
    const containerRect = container.getBoundingClientRect();
    
    const width = Math.max(800, containerRect.width - 32);
    const height = 320;
    
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    
    const chartType = this.currentChartType || 'temperature';
    
    let currentIndex = 0;
    if (hourly.time && hourly.time.length > 0) {
      const currentTime = new Date(current.time);
      const currentHour = new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate(), currentTime.getHours(), 0, 0);
      
      currentIndex = hourly.time.findIndex(timeStr => {
        const hourlyTime = new Date(timeStr);
        return hourlyTime >= currentHour;
      });
      
      if (currentIndex === -1) currentIndex = 0;
    }
    
    const dataLength = 24;
    const chartData = this.getChartData(hourly, currentIndex, dataLength, chartType);
    
    if (!chartData.primaryData.length) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No hourly data available', width / 2, height / 2);
      ctx.fillText('Please try refreshing or check your connection', width / 2, height / 2 + 30);
      return;
    }
    
    this.state.chartData = {
      ...chartData,
      type: chartType,
      canvas: { width, height }
    };
    
    this.drawChart(ctx, width, height, chartData, chartType);
    
    console.log('Chart rendered successfully', { 
      chartType, 
      dataPoints: chartData.primaryData.length,
      sampleData: chartData.primaryData.slice(0, 3) 
    });
  }

  getChartData(hourly, startIndex, length, chartType) {
    console.log('getChartData called:', { chartType, startIndex, length });
    
    if (!hourly || !hourly.time) {
      console.error('No hourly data available');
      return {
        hours: [],
        primaryData: [],
        secondaryData: [],
        primaryLabel: 'No Data',
        secondaryLabel: 'No Data'
      };
    }
    
    const endIndex = Math.min(startIndex + length, hourly.time.length);
    const actualLength = endIndex - startIndex;
    
    if (actualLength <= 0) {
      console.error('Invalid data range');
      return {
        hours: [],
        primaryData: [],
        secondaryData: [],
        primaryLabel: 'No Data',
        secondaryLabel: 'No Data'
      };
    }
    
    const hours = hourly.time.slice(startIndex, endIndex);
    
    let primaryData, secondaryData, primaryLabel, secondaryLabel;
    
    console.log('Processing chart type:', chartType);
    console.log('Available hourly keys:', Object.keys(hourly));
    
    switch (chartType) {
      case 'temperature':
        primaryData = hourly.temperature_2m?.slice(startIndex, endIndex) || [];
        secondaryData = (hourly.precipitation_probability || []).slice(startIndex, endIndex);
        primaryLabel = 'Temperature';
        secondaryLabel = 'Precipitation';
        break;
        
      case 'precipitation':
        primaryData = (hourly.precipitation_probability || []).slice(startIndex, endIndex);
        secondaryData = hourly.temperature_2m?.slice(startIndex, endIndex) || [];
        primaryLabel = 'Precipitation';
        secondaryLabel = 'Temperature';
        break;
        
      case 'wind':
        primaryData = (hourly.wind_speed_10m || []).slice(startIndex, endIndex);
        secondaryData = (hourly.precipitation_probability || []).slice(startIndex, endIndex);
        primaryLabel = 'Wind Speed';
        secondaryLabel = 'Precipitation';
        break;
        
      default:
        primaryData = hourly.temperature_2m?.slice(startIndex, endIndex) || [];
        secondaryData = (hourly.precipitation_probability || []).slice(startIndex, endIndex);
        primaryLabel = 'Temperature';
        secondaryLabel = 'Precipitation';
    }
    
    if (primaryData.length === 0) {
      console.warn(`No ${chartType} data available`);
      primaryData = new Array(actualLength).fill(0);
    }
    
    if (secondaryData.length === 0) {
      console.warn('No secondary data available');
      secondaryData = new Array(actualLength).fill(0);
    }
    
    primaryData = primaryData.map(val => (val !== null && val !== undefined) ? val : 0);
    secondaryData = secondaryData.map(val => (val !== null && val !== undefined) ? val : 0);
    
    console.log(`Chart data for ${chartType}:`, {
      hours: hours.length,
      primaryData: primaryData.length,
      secondaryData: secondaryData.length,
      samplePrimary: primaryData.slice(0, 3),
      sampleSecondary: secondaryData.slice(0, 3)
    });
    
    return {
      hours,
      primaryData,
      secondaryData,
      primaryLabel,
      secondaryLabel
    };
  }

  drawChart(ctx, width, height, data, chartType) {
    const padding = { top: 40, right: 60, bottom: 60, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    
    ctx.clearRect(0, 0, width, height);
    
    if (!data.primaryData || data.primaryData.length === 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data available', width / 2, height / 2);
      return;
    }
    
    let primaryMin, primaryMax, secondaryMin, secondaryMax;
    
    switch (chartType) {
      case 'temperature':
        primaryMin = Math.min(...data.primaryData) - 3;
        primaryMax = Math.max(...data.primaryData) + 3;
        secondaryMin = 0;
        secondaryMax = 100;
        break;
        
      case 'precipitation':
        primaryMin = 0;
        primaryMax = Math.max(100, Math.max(...data.primaryData) + 10);
        secondaryMin = Math.min(...data.secondaryData) - 3;
        secondaryMax = Math.max(...data.secondaryData) + 3;
        break;
        
      case 'wind':
        primaryMin = 0;
        primaryMax = Math.max(...data.primaryData) + 5;
        secondaryMin = 0;
        secondaryMax = 100;
        break;
        
      default:
        primaryMin = Math.min(...data.primaryData) - 2;
        primaryMax = Math.max(...data.primaryData) + 2;
        secondaryMin = 0;
        secondaryMax = Math.max(...data.secondaryData) + 10;
    }
    
    const xScale = (index) => padding.left + (index / Math.max(1, data.hours.length - 1)) * chartWidth;
    const primaryYScale = (value) => {
      const range = primaryMax - primaryMin;
      return padding.top + (1 - (value - primaryMin) / range) * chartHeight;
    };
    const secondaryYScale = (value) => {
      const range = secondaryMax - secondaryMin;
      return padding.top + (1 - (value - secondaryMin) / range) * chartHeight;
    };
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    
    for (let i = 0; i < data.hours.length; i += 4) {
      const x = xScale(i);
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, height - padding.bottom);
    }
    
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (i / 4) * chartHeight;
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
    }
    ctx.stroke();
    
    const chartColors = {
      temperature: { 
        primary: '#ff6b6b', 
        secondary: '#4ecdc4',
        area: 'rgba(255, 107, 107, 0.2)'
      },
      precipitation: { 
        primary: '#4fc3f7', 
        secondary: '#ff6b6b',
        area: 'rgba(79, 195, 247, 0.2)'
      },
      wind: { 
        primary: '#66bb6a', 
        secondary: '#4fc3f7',
        area: 'rgba(102, 187, 106, 0.2)'
      }
    };
    
    const colors = chartColors[chartType] || chartColors.temperature;
    
    if (data.secondaryData && data.secondaryData.some(val => val > 0)) {
      ctx.strokeStyle = colors.secondary;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      
      data.secondaryData.forEach((value, i) => {
        const x = xScale(i);
        const y = secondaryYScale(value);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
    
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, colors.area);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0.02)');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    
    data.primaryData.forEach((value, i) => {
      const x = xScale(i);
      const y = primaryYScale(value);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    
    ctx.lineTo(xScale(data.primaryData.length - 1), height - padding.bottom);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    
    data.primaryData.forEach((value, i) => {
      const x = xScale(i);
      const y = primaryYScale(value);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    
    ctx.fillStyle = colors.primary;
    data.primaryData.forEach((value, i) => {
      if (i % 3 === 0) {
        const x = xScale(i);
        const y = primaryYScale(value);
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    
    data.hours.forEach((hour, i) => {
      if (i % 4 === 0) {
        const x = xScale(i);
        const time = new Date(hour).toLocaleTimeString([], { 
          hour: 'numeric',
          hour12: true 
        });
        ctx.fillText(time, x, height - padding.bottom + 20);
      }
    });
    
    ctx.textAlign = 'left';
    const primaryUnit = this.getChartUnit(chartType, 'primary');
    const secondaryUnit = this.getChartUnit(chartType, 'secondary');
    
    ctx.fillText(`${Math.round(primaryMax)}${primaryUnit}`, 10, padding.top + 15);
    ctx.fillText(`${Math.round(primaryMin)}${primaryUnit}`, 10, height - padding.bottom - 5);
    
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(secondaryMax)}${secondaryUnit}`, width - 10, padding.top + 15);
    
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'left';
    
    ctx.fillStyle = colors.primary;
    ctx.fillRect(width - 200, 15, 12, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillText(data.primaryLabel, width - 185, 20);
    
    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    ctx.moveTo(width - 200, 35);
    ctx.lineTo(width - 188, 35);
    ctx.stroke();
    ctx.setLineDash([]);
    
    ctx.fillText(data.secondaryLabel, width - 185, 39);
  }

  getChartUnit(chartType, dataType) {
    const units = {
      temperature: { primary: '°C', secondary: '%' },
      precipitation: { primary: '%', secondary: '°C' },
      wind: { primary: 'km/h', secondary: '%' }
    };
    
    return units[chartType]?.[dataType] || '';
  }

  handleChartHover(e) {
    if (!this.state.chartData) return;
    
    const canvas = this.elements.hourlyCanvas;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const padding = 60;
    const chartWidth = rect.width - (padding * 2);
    const relativeX = Math.max(0, Math.min(chartWidth, x - padding));
    const dataIndex = Math.round((relativeX / chartWidth) * (this.state.chartData.hours.length - 1));
    
    if (dataIndex >= 0 && dataIndex < this.state.chartData.hours.length) {
      const data = this.state.chartData;
      const hour = data.hours[dataIndex];
      const primaryValue = data.primaryData[dataIndex];
      const secondaryValue = data.secondaryData[dataIndex];
      
      this.showChartTooltip(e.clientX, e.clientY, {
        time: new Date(hour).toLocaleTimeString([], { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true 
        }),
        primary: `${data.primaryLabel}: ${Math.round(primaryValue)}${this.getUnit(data.type, 'primary')}`,
        secondary: `${data.secondaryLabel}: ${Math.round(secondaryValue)}${this.getUnit(data.type, 'secondary')}`
      });
    }
  }

  getUnit(chartType, dataType) {
    const units = {
      temperature: { primary: '°C', secondary: '%' },
      precipitation: { primary: '%', secondary: '°C' },
      wind: { primary: ' km/h', secondary: '%' }
    };
    
    return units[chartType]?.[dataType] || '';
  }

  showChartTooltip(x, y, data) {
    if (!this.elements.chartTooltip) return;
    
    this.elements.chartTooltip.innerHTML = `
      <div style="font-weight: 600; margin-bottom: 4px;">${data.time}</div>
      <div style="color: #ff6b6b; margin-bottom: 2px;">${data.primary}</div>
      <div style="color: #4ecdc4;">${data.secondary}</div>
    `;
    
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let tooltipX = x + 10;
    let tooltipY = y - 10;
    
    if (tooltipX + 150 > viewportWidth) tooltipX = x - 160;
    if (tooltipY - 80 < 0) tooltipY = y + 20;
    
    this.elements.chartTooltip.style.left = tooltipX + 'px';
    this.elements.chartTooltip.style.top = tooltipY + 'px';
    this.elements.chartTooltip.classList.add('show');
  }

  hideChartTooltip() {
    if (this.elements.chartTooltip) {
      this.elements.chartTooltip.classList.remove('show');
    }
  }

  renderForecast() {
    const { daily } = this.state.weatherData;
    this.elements.forecast.innerHTML = '';
    
    const template = this.$('#tpl-forecast-card');
    if (!template) return;
    
    for (let i = 0; i < Math.min(7, daily.time.length); i++) {
      const card = template.content.cloneNode(true);
      const cardElement = card.querySelector('.forecast-card');
      
      const date = new Date(daily.time[i]);
      card.querySelector('.day-name').textContent = date.toLocaleDateString([], { weekday: 'short' });
      card.querySelector('.day-date').textContent = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      
      const weatherInfo = WMO_CODES[daily.weather_code[i]] || { label: 'Unknown', type: 'cloudy' };
      card.querySelector('.forecast-icon').textContent = this.getWeatherEmoji(weatherInfo.type);
      
      card.querySelector('.temp-max').textContent = Math.round(daily.temperature_2m_max[i]) + '°';
      card.querySelector('.temp-min').textContent = Math.round(daily.temperature_2m_min[i]) + '°';
      
      card.querySelector('.weather-desc').textContent = weatherInfo.label;
      
      const precipSum = daily.precipitation_sum?.[i] || 0;
      const windMax = daily.wind_speed_10m_max?.[i] || 0;
      
      const miniMetrics = card.querySelectorAll('.mini-value');
      miniMetrics[0].textContent = Math.round(precipSum) + 'mm';
      miniMetrics[1].textContent = Math.round(windMax) + ' km/h';
      
      this.elements.forecast.appendChild(cardElement);
    }
  }

  renderSunMoon() {
    const { daily, current } = this.state.weatherData;
    const currentPlace = this.state.currentPlace;
    
    if (!daily || !currentPlace) {
      console.log('Missing data for sun/moon calculations');
      return;
    }
    
    const now = new Date();
    
    if (daily.sunrise?.[0] && daily.sunset?.[0]) {
      const sunrise = new Date(daily.sunrise[0]);
      const sunset = new Date(daily.sunset[0]);
      
      console.log('Sun calculation:', { 
        now: now.toISOString(), 
        sunrise: sunrise.toISOString(), 
        sunset: sunset.toISOString(),
        location: `${currentPlace.name} (${currentPlace.lat}, ${currentPlace.lon})`
      });
      
      this.elements.sunriseTime.textContent = sunrise.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
      this.elements.sunsetTime.textContent = sunset.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
      
      this.updateSunPosition(sunrise, sunset, now);
    } else {
      this.calculateAndSetSunTimes(currentPlace.lat, currentPlace.lon, now);
    }
    
    this.updateMoonPhase();
    this.updateDayNightSwitch(now);
  }

  updateSunPosition(sunrise, sunset, now) {
    if (!this.elements.sunPosition) return;
    
    const dayDuration = sunset.getTime() - sunrise.getTime();
    let sunProgress = 0;
    let isDaytime = false;
    
    if (now >= sunrise && now <= sunset) {
      const elapsed = now.getTime() - sunrise.getTime();
      sunProgress = (elapsed / dayDuration) * 100;
      isDaytime = true;
    } else if (now < sunrise) {
      sunProgress = 0;
      isDaytime = false;
    } else {
      sunProgress = 100;
      isDaytime = false;
    }
    
    const radians = (sunProgress / 100) * Math.PI;
    const arcX = sunProgress;
    const arcY = Math.sin(radians) * 30;
    
    this.elements.sunPosition.style.left = `${Math.max(5, Math.min(95, arcX))}%`;
    this.elements.sunPosition.style.bottom = `${15 + arcY}px`;
    
    const icon = isDaytime ? '☀️' : '🌙';
    
    if (this.elements.sunPosition.textContent !== icon) {
      this.elements.sunPosition.textContent = icon;
      
      this.elements.sunPosition.style.transform = 'translate(-50%, -50%) scale(1.2)';
      setTimeout(() => {
        this.elements.sunPosition.style.transform = 'translate(-50%, -50%) scale(1)';
      }, 300);
    }
    
    console.log('Sun position updated:', { 
      progress: sunProgress.toFixed(1) + '%', 
      isDaytime, 
      icon,
      position: `${arcX.toFixed(1)}%, ${(15 + arcY).toFixed(1)}px`
    });
  }

  calculateAndSetSunTimes(latitude, longitude, date) {
    const sunTimes = this.calculateSunTimes(latitude, longitude, date);
    
    if (sunTimes.sunrise && sunTimes.sunset) {
      if (this.elements.sunriseTime) {
        this.elements.sunriseTime.textContent = sunTimes.sunrise.toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
      }
      
      if (this.elements.sunsetTime) {
        this.elements.sunsetTime.textContent = sunTimes.sunset.toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
      }
      
      this.updateSunPosition(sunTimes.sunrise, sunTimes.sunset, date);
    }
  }

  calculateSunTimes(latitude, longitude, date) {
    const rad = Math.PI / 180;
    const deg = 180 / Math.PI;
    
    const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
    
    const declination = 23.45 * Math.sin(rad * (360 * (284 + dayOfYear) / 365));
    
    const hourAngle = Math.acos(-Math.tan(rad * latitude) * Math.tan(rad * declination)) * deg;
    
    const sunriseHour = 12 - (hourAngle + longitude) / 15;
    const sunsetHour = 12 + (hourAngle - longitude) / 15;
    
    const sunrise = new Date(date);
    sunrise.setHours(Math.floor(sunriseHour), Math.round((sunriseHour % 1) * 60), 0, 0);
    
    const sunset = new Date(date);
    sunset.setHours(Math.floor(sunsetHour), Math.round((sunsetHour % 1) * 60), 0, 0);
    
    return { sunrise, sunset };
  }

  updateMoonPhase() {
    const now = new Date();
    const moonData = this.calculateMoonPhase(now);
    
    if (this.elements.moonVisual) {
      this.elements.moonVisual.textContent = moonData.emoji;
    }
    
    if (this.elements.moonPhaseName) {
      this.elements.moonPhaseName.textContent = moonData.name;
    }
    
    if (this.elements.moonIllumination) {
      this.elements.moonIllumination.textContent = `${moonData.illumination}% illuminated`;
    }
    
    console.log('Moon phase updated:', moonData);
  }

  calculateMoonPhase(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    let adjustedYear = year;
    let adjustedMonth = month;
    
    if (month < 3) {
      adjustedYear--;
      adjustedMonth += 12;
    }
    
    adjustedMonth++;
    
    const c = Math.floor(365.25 * adjustedYear);
    const e = Math.floor(30.6 * adjustedMonth);
    let jd = c + e + day - 694039.09;
    
    jd /= 29.5305882;
    const b = parseInt(jd);
    jd -= b;
    
    const phaseNumber = Math.round(jd * 8);
    const normalizedPhase = phaseNumber >= 8 ? 0 : phaseNumber;
    
    const phases = [
      { name: 'New Moon', emoji: '🌑', illumination: 0 },
      { name: 'Waxing Crescent', emoji: '🌒', illumination: 25 },
      { name: 'First Quarter', emoji: '🌓', illumination: 50 },
      { name: 'Waxing Gibbous', emoji: '🌔', illumination: 75 },
      { name: 'Full Moon', emoji: '🌕', illumination: 100 },
      { name: 'Waning Gibbous', emoji: '🌖', illumination: 75 },
      { name: 'Last Quarter', emoji: '🌗', illumination: 50 },
      { name: 'Waning Crescent', emoji: '🌘', illumination: 25 }
    ];
    
    return phases[normalizedPhase];
  }

  updateDayNightSwitch(now = new Date()) {
    const { daily } = this.state.weatherData;
    
    if (daily?.sunrise?.[0] && daily?.sunset?.[0]) {
      const sunrise = new Date(daily.sunrise[0]);
      const sunset = new Date(daily.sunset[0]);
      const isDaytime = now >= sunrise && now <= sunset;
      
      const switchTrack = this.$('.switch-track');
      const switchThumb = this.$('.switch-thumb');
      
      if (switchTrack && switchThumb) {
        if (isDaytime) {
          switchThumb.style.transform = 'translateX(24px)';
          switchTrack.style.background = 'rgba(255, 193, 7, 0.4)';
          switchTrack.style.borderColor = 'rgba(255, 193, 7, 0.6)';
        } else {
          switchThumb.style.transform = 'translateX(0px)';
          switchTrack.style.background = 'rgba(63, 81, 181, 0.4)';
          switchTrack.style.borderColor = 'rgba(63, 81, 181, 0.6)';
        }
      }
    }
  }

  updateLocationDisplay() {
    const place = this.state.currentPlace;
    if (!place) return;
    
    this.elements.placeName.textContent = `${place.name}${place.admin ? ', ' + place.admin : ''}`;
    
    const lastUpdate = this.state.lastUpdate;
    const timeString = lastUpdate ? lastUpdate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Never';
    this.elements.placeMeta.textContent = `${place.country || ''} • Updated ${timeString}`;
    
    this.elements.lastUpdated.textContent = `Last updated: ${timeString}`;
  }

  generateAIInsights() {
    this.elements.aiThinking.style.display = 'flex';
    
    setTimeout(() => {
      const { current, daily } = this.state.weatherData;
      
      const weatherInsight = this.generateWeatherInsight(current, daily);
      const clothingAdvice = this.generateClothingAdvice(current);
      const activityAdvice = this.generateActivityAdvice(current, daily);
      
      this.typeText(this.elements.aiSuggestion, weatherInsight);
      
      setTimeout(() => {
        this.typeText(this.elements.clothingSuggestion, clothingAdvice);
      }, 1000);
      
      setTimeout(() => {
        this.typeText(this.elements.activitySuggestion, activityAdvice);
        this.elements.aiThinking.style.display = 'none';
      }, 2000);
      
    }, 2000);
  }

  generateWeatherInsight(current, daily) {
    const temp = Math.round(current.temperature_2m);
    const humidity = current.relative_humidity_2m;
    const windSpeed = current.wind_speed_10m;
    const weatherCode = current.weather_code;
    
    if ([95, 96, 99].includes(weatherCode)) {
      return `⚡ Thunderstorms detected! Stay indoors and avoid outdoor activities.`;
    } else if (temp > 30) {
      return `🔥 Very hot at ${temp}°C! Stay hydrated and avoid prolonged sun exposure.`;
    } else if (temp < 0) {
      return `🧊 Freezing conditions at ${temp}°C. Bundle up and watch for icy surfaces.`;
    } else if (humidity > 80) {
      return `💧 High humidity at ${Math.round(humidity)}% makes it feel warmer than ${temp}°C.`;
    } else if (windSpeed > 25) {
      return `💨 Strong winds at ${Math.round(windSpeed)} km/h. Secure loose items and dress warmly.`;
    } else {
      return `✨ Pleasant weather conditions with ${temp}°C. Perfect for outdoor activities!`;
    }
  }

  generateClothingAdvice(current) {
    const temp = Math.round(current.temperature_2m);
    const weatherCode = current.weather_code;
    const isRainy = [51, 53, 55, 61, 63, 65, 80, 81, 82].includes(weatherCode);
    const isSnowy = [71, 73, 75, 77, 85, 86].includes(weatherCode);
    
    if (isSnowy) {
      return "❄️ Snow expected! Wear warm, waterproof layers, boots, and don't forget gloves and a hat.";
    } else if (isRainy) {
      return temp > 15 ? 
        "🌧️ Rain likely - bring a light waterproof jacket and umbrella. Breathable layers recommended." :
        "🌧️ Cold rain expected - waterproof jacket, warm layers, and closed shoes are essential.";
    } else if (temp > 25) {
      return "☀️ Hot weather! Light, loose clothing, sunglasses, and sun hat recommended. Stay cool!";
    } else if (temp > 15) {
      return "👕 Mild temperature - perfect for layers. Light jacket or sweater should be comfortable.";
    } else if (temp > 5) {
      return "🧥 Cool weather - warm jacket, long pants, and closed shoes. Layer up for comfort.";
    } else {
      return "🧣 Cold conditions! Heavy coat, warm layers, gloves, hat, and scarf recommended.";
    }
  }

  generateActivityAdvice(current, daily) {
    const temp = Math.round(current.temperature_2m);
    const weatherCode = current.weather_code;
    const uvIndex = daily?.uv_index_max?.[0] || 0;
    
    if ([95, 96, 99].includes(weatherCode)) {
      return "🏠 Thunderstorms expected - perfect day for indoor activities like reading, movies, or gaming.";
    } else if ([61, 63, 65, 80, 81, 82].includes(weatherCode)) {
      return "☔ Rainy day ahead - great for museums, cafes, shopping, or cozy indoor hobbies.";
    } else if (temp > 28 && uvIndex > 8) {
      return "🏖️ Hot and sunny! Perfect for swimming or water activities, but seek shade during midday.";
    } else if (temp > 20 && temp < 26) {
      return "🚴 Ideal weather for outdoor fun! Great for hiking, cycling, picnics, or sports.";
    } else if ([71, 73, 75, 77, 85, 86].includes(weatherCode)) {
      return "⛄ Snow day! Perfect for winter sports, snowman building, or warm indoor activities.";
    } else if (temp < 5) {
      return "🔥 Cold day - ideal for hot cocoa, indoor workouts, or bundled-up winter walks.";
    } else {
      return "🚶 Good weather for outdoor exploration, light exercise, or enjoying nature!";
    }
  }

  typeText(element, text) {
    if (!element) return;
    
    element.textContent = '';
    let i = 0;
    
    const typeInterval = setInterval(() => {
      element.textContent += text[i];
      i++;
      if (i >= text.length) {
        clearInterval(typeInterval);
      }
    }, 30);
  }

  createWeatherIcon(type, isDay, weatherCode) {
    const baseClass = 'weather-icon';
    let iconContent = '';
    
    const iconStyle = `
      font-size: 10rem !important;
      line-height: 1 !important;
      width: 10rem !important;
      height: 10rem !important;
      min-width: 10rem !important;
      min-height: 10rem !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      transform: scale(1) !important;
    `;
    
    switch (type) {
      case 'clear':
        iconContent = isDay ? 
          `<div class="sun-icon" style="${iconStyle}">☀️</div>` : 
          `<div class="moon-icon" style="${iconStyle}">🌙</div>`;
        break;
      case 'partly':
        iconContent = isDay ? 
          `<div class="partly-sunny" style="${iconStyle}">⛅</div>` : 
          `<div class="partly-cloudy-night" style="${iconStyle}">☁️</div>`;
        break;
      case 'cloudy':
        iconContent = `<div class="cloudy-icon" style="${iconStyle}">☁️</div>`;
        break;
      case 'rain':
      case 'drizzle':
        iconContent = `<div class="rain-icon" style="${iconStyle}">🌧️</div>`;
        break;
      case 'snow':
        iconContent = `<div class="snow-icon" style="${iconStyle}">❄️</div>`;
        break;
      case 'storm':
        iconContent = `<div class="storm-icon" style="${iconStyle}">⛈️</div>`;
        break;
      case 'fog':
        iconContent = `<div class="fog-icon" style="${iconStyle}">🌫️</div>`;
        break;
      default:
        iconContent = `<div class="default-icon" style="${iconStyle}">🌤️</div>`;
    }
    
    return `<div class="${baseClass} ${type}-weather" style="${iconStyle}" title="${this.getWeatherDescription(type, isDay)}">${iconContent}</div>`;
  }

  getWeatherDescription(type, isDay) {
    const descriptions = {
      clear: isDay ? 'Clear sunny day' : 'Clear night',
      partly: isDay ? 'Partly cloudy day' : 'Partly cloudy night',
      cloudy: 'Overcast sky',
      rain: 'Rainy weather',
      drizzle: 'Light drizzle',
      snow: 'Snow fall',
      storm: 'Thunderstorm',
      fog: 'Foggy conditions'
    };
    
    return descriptions[type] || 'Weather conditions';
  }

  getWeatherEmoji(type) {
    const emojiMap = {
      clear: '☀️',
      partly: '⛅',
      cloudy: '☁️',
      rain: '🌧️',
      drizzle: '🌦️',
      snow: '❄️',
      storm: '⛈️',
      fog: '🌫️'
    };
    
    return emojiMap[type] || '🌤️';
  }

  generateWeatherSubtitle(current) {
    const temp = Math.round(current.temperature_2m);
    const humidity = Math.round(current.relative_humidity_2m);
    const windSpeed = Math.round(current.wind_speed_10m);
    
    return `${temp}°C • ${humidity}% humidity • ${windSpeed} km/h wind`;
  }

  getComfortLevel(temperature) {
    if (temperature < 10) return 20;
    if (temperature < 18) return 50;
    if (temperature < 25) return 90;
    if (temperature < 30) return 70;
    return 30;
  }

  animateNumberChange(element, newValue, suffix = '') {
    if (!element) return;
    
    const currentValue = parseInt(element.textContent) || 0;
    const duration = 1000;
    const steps = 30;
    const stepValue = (newValue - currentValue) / steps;
    let currentStep = 0;
    
    const interval = setInterval(() => {
      currentStep++;
      const value = Math.round(currentValue + (stepValue * currentStep));
      element.textContent = value + suffix;
      
      if (currentStep >= steps) {
        clearInterval(interval);
        element.textContent = newValue + suffix;
        
        element.style.setProperty('font-size', '6rem', 'important');
        element.style.setProperty('font-weight', '800', 'important');
        element.style.setProperty('line-height', '0.9', 'important');
      }
    }, duration / steps);
  }

  animateMetricBar(barElement, percentage) {
    if (!barElement) return;
    
    setTimeout(() => {
      barElement.style.width = `${Math.min(percentage, 100)}%`;
    }, 100);
  }

  animateWaterDrop(humidity) {
    if (!this.elements.humidityDrop) return;
    
    const scale = 0.8 + (humidity / 100) * 0.4;
    this.elements.humidityDrop.style.transform = `rotate(-45deg) scale(${scale})`;
  }

  animateWindArrow(direction) {
    if (!this.elements.windArrow) return;
    
    this.elements.windArrow.style.transform = `rotate(${direction}deg)`;
  }

  animateUVIndicator(uvIndex) {
    if (!this.elements.uvIndicator) return;
    
    const position = Math.min((uvIndex / 11) * 100, 100);
    this.elements.uvIndicator.style.left = `${position}%`;
  }

  animatePressureGauge(pressure) {
    if (!this.elements.pressureNeedle) return;
    
    const minPressure = 980;
    const maxPressure = 1040;
    const normalizedPressure = Math.max(0, Math.min(1, (pressure - minPressure) / (maxPressure - minPressure)));
    const angle = -90 + (normalizedPressure * 180);
    
    this.elements.pressureNeedle.style.transform = `rotate(${angle}deg)`;
  }

  animateVisibilityLine(visibility) {
    if (!this.elements.visibilityLine) return;
    
    const maxVisibility = 10;
    const percentage = Math.min((visibility / maxVisibility) * 100, 100);
    
    setTimeout(() => {
      this.elements.visibilityLine.style.width = `${percentage}%`;
    }, 200);
  }

  loadFavorites() {
    this.elements.favorites.innerHTML = '';
    
    this.state.favorites.forEach(favorite => {
      this.addFavoriteCard(favorite);
    });
  }

  async saveFavorite() {
    if (!this.state.currentPlace) {
      this.showNotification('No location to save!', 'error');
      return;
    }

    const place = this.state.currentPlace;
    
    const exists = this.state.favorites.some(fav => 
      Math.abs(fav.lat - place.lat) < 0.01 && Math.abs(fav.lon - place.lon) < 0.01
    );
    
    if (exists) {
      this.showNotification('Location already in favorites!', 'error');
      return;
    }

    this.state.favorites.push({...place});
    localStorage.setItem('favorites', JSON.stringify(this.state.favorites));
    
    this.addFavoriteCard(place);
    this.showNotification('Location added to favorites!', 'success');
  }

  addFavoriteCard(place) {
    const template = this.$('#tpl-favorite-card');
    if (!template) return;
    
    const card = template.content.cloneNode(true);
    const cardElement = card.querySelector('.favorite-card');
    
    card.querySelector('.fav-name').textContent = place.name;
    card.querySelector('.fav-temp').textContent = '--°';
    card.querySelector('.fav-desc').textContent = 'Loading...';
    card.querySelector('.fav-time').textContent = '--';
    
    cardElement.addEventListener('click', async (e) => {
      if (!e.target.classList.contains('fav-remove')) {
        await this.setLocation(place);
      }
    });
    
    const removeBtn = card.querySelector('.fav-remove');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.removeFavorite(place, cardElement);
    });
    
    this.elements.favorites.appendChild(cardElement);
    
    this.loadFavoriteWeather(place, cardElement);
  }

  async loadFavoriteWeather(place, cardElement) {
    try {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', place.lat);
      url.searchParams.set('longitude', place.lon);
      url.searchParams.set('current', 'temperature_2m,weather_code');
      url.searchParams.set('timezone', 'auto');

      const response = await fetch(url);
      const data = await response.json();
      
      if (data.current) {
        const temp = Math.round(data.current.temperature_2m);
        const weatherInfo = WMO_CODES[data.current.weather_code] || { label: 'Unknown', type: 'cloudy' };
        const now = new Date();
        
        cardElement.querySelector('.fav-temp').textContent = temp + '°';
        cardElement.querySelector('.fav-desc').textContent = weatherInfo.label;
        cardElement.querySelector('.fav-time').textContent = now.toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
        cardElement.querySelector('.fav-icon').textContent = this.getWeatherEmoji(weatherInfo.type);
      }
    } catch (error) {
      console.error('Failed to load weather for favorite:', error);
      cardElement.querySelector('.fav-desc').textContent = 'Weather unavailable';
    }
  }

  removeFavorite(place, cardElement) {
    this.state.favorites = this.state.favorites.filter(fav => 
      !(Math.abs(fav.lat - place.lat) < 0.01 && Math.abs(fav.lon - place.lon) < 0.01)
    );
    
    localStorage.setItem('favorites', JSON.stringify(this.state.favorites));
    
    cardElement.style.transform = 'translateX(-100%)';
    cardElement.style.opacity = '0';
    
    setTimeout(() => {
      if (cardElement.parentNode) {
        cardElement.parentNode.removeChild(cardElement);
      }
    }, 300);
    
    this.showNotification('Location removed from favorites', 'success');
  }

  async handleVoiceSearch() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      this.showNotification('Voice search is not supported in your browser.', 'error');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    this.elements.btnVoice.style.background = 'rgba(239, 68, 68, 0.2)';
    this.elements.btnVoice.querySelector('.btn-icon').textContent = '🎙️';
    
    recognition.onstart = () => {
      this.showNotification('Listening... speak now!', 'info');
    };

    recognition.onresult = async (event) => {
      const transcript = event.results[0][0].transcript.trim();
      this.elements.searchInput.value = transcript;
      this.showNotification(`Heard: "${transcript}"`, 'success');
      
      await this.handleSearch({ preventDefault: () => {} });
    };

    recognition.onerror = (event) => {
      this.showNotification('Voice search failed. Please try again.', 'error');
      console.error('Speech recognition error:', event.error);
    };

    recognition.onend = () => {
      this.elements.btnVoice.style.background = '';
      this.elements.btnVoice.querySelector('.btn-icon').textContent = '🎤';
    };

    try {
      recognition.start();
    } catch (error) {
      this.showNotification('Could not start voice search.', 'error');
      recognition.onend();
    }
  }

  toggleTheme() {
    this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light', this.state.theme === 'light');
    localStorage.setItem('theme', this.state.theme);
    
    const themeIcon = this.elements.btnTheme.querySelector('.theme-icon');
    if (themeIcon) {
      themeIcon.textContent = this.state.theme === 'dark' ? '☀️' : '🌙';
    }
    
    this.showNotification(`Switched to ${this.state.theme} mode`, 'success');
  }

  initTheme() {
    document.body.classList.toggle('light', this.state.theme === 'light');
    const themeIcon = this.elements.btnTheme.querySelector('.theme-icon');
    if (themeIcon) {
      themeIcon.textContent = this.state.theme === 'dark' ? '☀️' : '🌙';
    }
  }

  showLoading(message = 'Loading...') {
    this.state.isLoading = true;
    if (this.elements.loadingText) {
      this.elements.loadingText.textContent = message;
    }
    this.elements.loading.classList.add('show');
  }

  hideLoading() {
    this.state.isLoading = false;
    this.elements.loading.classList.remove('show');
  }

  showNotification(message, type = 'info') {
    const existingNotifications = this.$$('.notification');
    existingNotifications.forEach(notification => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    });

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const iconMap = {
      info: 'ℹ️',
      success: '✅',
      error: '⚠️'
    };
    
    notification.innerHTML = `
      <span class="notification-icon">${iconMap[type] || 'ℹ️'}</span>
      <span class="notification-message">${message}</span>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  handleGlobalClick(e) {
    if (!this.elements.searchForm.contains(e.target)) {
      this.elements.autocomplete.classList.remove('show');
    }
  }

  handleResize() {
    if (this.state.chartData) {
      setTimeout(() => {
        this.renderHourlyChart();
      }, 100);
    }
  }

  startBackgroundUpdates() {
    setInterval(() => {
      if (this.state.currentPlace && !this.state.isLoading) {
        this.fetchWeather();
      }
    }, 10 * 60 * 1000);
    
    setInterval(() => {
      this.updateLocationDisplay();
      this.renderSunMoon();
    }, 60 * 1000);
    
    setInterval(() => {
      this.updateFavoritesWeather();
    }, 30 * 60 * 1000);
  }

  async updateFavoritesWeather() {
    const favoriteCards = this.$$('.favorite-card');
    
    for (let i = 0; i < Math.min(this.state.favorites.length, favoriteCards.length); i++) {
      const favorite = this.state.favorites[i];
      const card = favoriteCards[i];
      
      if (favorite && card) {
        await this.loadFavoriteWeather(favorite, card);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  handleError(error, context = 'Unknown') {
    console.error(`Error in ${context}:`, error);
    this.showNotification(`Something went wrong. Please try again.`, 'error');
  }

  destroy() {
    if (this.iconObserver) {
      this.iconObserver.disconnect();
    }
    if (this.globalObserver) {
      this.globalObserver.disconnect();
    }
    if (this.iconSizeInterval) {
      clearInterval(this.iconSizeInterval);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    window.auroraWeather = new AuroraWeather();
    console.log('🎉 Aurora Weather Dashboard initialized with working buttons!');
  } catch (error) {
    console.error('❌ Failed to initialize Aurora Weather:', error);
    
    document.body.innerHTML = `
      <div style="
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        font-family: system-ui, sans-serif;
        text-align: center;
        padding: 20px;
      ">
        <div>
          <h1 style="font-size: 2rem; margin-bottom: 1rem;">⚠️ Application Error</h1>
          <p style="font-size: 1.1rem; margin-bottom: 1rem;">
            Failed to initialize Aurora Weather Dashboard.
          </p>
          <p style="opacity: 0.8;">
            Please refresh the page or check your internet connection.
          </p>
          <button 
            onclick="window.location.reload()" 
            style="
              margin-top: 2rem;
              padding: 12px 24px;
              background: rgba(255,255,255,0.2);
              border: 1px solid rgba(255,255,255,0.3);
              border-radius: 8px;
              color: white;
              font-size: 1rem;
              cursor: pointer;
              backdrop-filter: blur(10px);
            "
          >
            🔄 Refresh Page
          </button>
        </div>
      </div>
    `;
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered: ', registration);
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuroraWeather;
}
