// 全局变量
let map;
let currentYear = 2000;
let currentExample = 1;
let yearRange = { min: 2000, max: 2020 };

// 存储两个示例的水体数据
let waterData = {
    1: {},  // 示例一：青海湖
    2: {}   // 示例二：姊妹湖
};

// 存储两个示例的水体边界数据
let waterBoundaries = {
    1: {},  // 示例一：青海湖边界
    2: {}   // 示例二：姊妹湖边界
};

// 图层控制
let layers = {
    satellite: null,
    water: null
};

// 初始化函数
async function init() {
    console.log("初始化系统");
    initYearSelect();
    initMap();
    bindEvents();
    
    // 加载真实数据
    try {
        await loadRealData();
        console.log("数据加载成功");
        updateDisplay(currentYear);
    } catch (error) {
        console.error("数据加载失败:", error);
        alert("数据加载失败，请检查控制台错误信息");
    }
}

// 初始化年份选择下拉框
function initYearSelect() {
    const yearSelect = document.getElementById('yearSelect');
    yearSelect.innerHTML = '';
    
    for (let year = yearRange.min; year <= yearRange.max; year++) {
        const option = document.createElement('option');
        option.value = year;
        option.textContent = year;
        if (year === currentYear) option.selected = true;
        yearSelect.appendChild(option);
    }
    
    document.getElementById('yearSlider').min = yearRange.min;
    document.getElementById('yearSlider').max = yearRange.max;
    document.getElementById('yearSlider').value = currentYear;
    document.getElementById('sliderValue').textContent = currentYear;
}

// 初始化地图
function initMap() {
    map = L.map('map', {
        center: [36.948, 100.134],
        zoom: 8,
        zoomControl: false
    });
    
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    
    // ESRI卫星影像
    layers.satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 18,
        minZoom: 5
    }).addTo(map);
    
    // 水体图层（初始为空，稍后添加数据）
    layers.water = L.layerGroup().addTo(map);
    
    // 图层控制
    const baseMaps = {
        "卫星影像": layers.satellite
    };
    
    const overlayMaps = {
        "水体": layers.water
    };
    
    L.control.layers(baseMaps, overlayMaps).addTo(map);
}

// 绑定事件
function bindEvents() {
    // 年份选择下拉框
    document.getElementById('yearSelect').addEventListener('change', function() {
        currentYear = parseInt(this.value);
        document.getElementById('yearSlider').value = currentYear;
        document.getElementById('sliderValue').textContent = currentYear;
        updateWaterVisualization(currentYear);
    });
    
    // 年份滑块
    document.getElementById('yearSlider').addEventListener('input', function() {
        const year = parseInt(this.value);
        document.getElementById('sliderValue').textContent = year;
        currentYear = year;
        document.getElementById('yearSelect').value = year;
        updateWaterVisualization(year);
    });
    
    // 示例切换按钮
    document.getElementById('example1Btn').addEventListener('click', function() {
        if (currentExample !== 1) switchExample(1);
    });
    
    document.getElementById('example2Btn').addEventListener('click', function() {
        if (currentExample !== 2) switchExample(2);
    });
}

// 切换示例
function switchExample(exampleId) {
    currentExample = exampleId;
    
    // 更新按钮样式
    document.getElementById('example1Btn').className = `example-btn ${exampleId === 1 ? 'btn-active' : 'btn-inactive'}`;
    document.getElementById('example2Btn').className = `example-btn ${exampleId === 2 ? 'btn-active' : 'btn-inactive'}`;
    
    // 更新描述
    document.getElementById('example1Desc').classList.toggle('hidden', exampleId !== 1);
    document.getElementById('example2Desc').classList.toggle('hidden', exampleId !== 2);
    
    // 切换到对应位置
    const center = exampleId === 1 ? [36.948, 100.134] : [34.92, 97.70];
    map.flyTo(center, 8, { duration: 1 });
    
    // 更新显示
    updateWaterVisualization(currentYear);
}

// 根据年份获取颜色
function getColorByYear(year) {
    const baseHue = 190;
    const hueVariation = ((year - yearRange.min) / (yearRange.max - yearRange.min)) * 30;
    const hue = baseHue - hueVariation;
    const opacity = 0.5 + ((year - yearRange.min) / (yearRange.max - yearRange.min)) * 0.3;
    
    return `hsla(${hue}, 80%, 60%, ${opacity})`;
}

// 更新显示
function updateDisplay(year) {
    document.getElementById('yearSelect').value = year;
    document.getElementById('yearSlider').value = year;
    document.getElementById('sliderValue').textContent = year;
    updateWaterVisualization(year);
}

// 更新水体可视化
function updateWaterVisualization(year) {
    // 清除现有的水体图层
    layers.water.clearLayers();
    
    const boundaryData = waterBoundaries[currentExample][year];
    
    if (boundaryData && boundaryData.features && boundaryData.features.length > 0) {
        // 创建 GeoJSON 图层
        const geoJsonLayer = L.geoJSON(boundaryData, {
            style: {
                color: waterData[currentExample][year].color,
                weight: 2,
                fillColor: waterData[currentExample][year].color,
                fillOpacity: 0.6
            }
        }).addTo(layers.water);
        
        document.getElementById('areaValue').textContent = waterData[currentExample][year].area.toFixed(1);
        
        // 调整地图视图
        const bounds = geoJsonLayer.getBounds();
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50] });
        }
    } else {
        console.warn(`没有可用的边界数据: 示例 ${currentExample}, 年份 ${year}`);
        document.getElementById('areaValue').textContent = "0";
        
        // 如果没有数据，回到默认视图
        const center = currentExample === 1 ? [36.948, 100.134] : [34.92, 97.70];
        map.setView(center, 8);
    }
}

// 加载真实数据
// 修改app.js中的loadRealData函数
async function loadRealData() {
    console.log("开始加载静态数据...");
    
    // 改为本地数据路径
    const baseUrl = '/data';  // 数据将放在项目根目录的data文件夹下

    const loadPromises = [];
    
    for (let year = yearRange.min; year <= yearRange.max; year++) {
        loadPromises.push(
            loadLakeData(1, year, `${baseUrl}/qinghai_lake/boundaries/${year}.json`)
        );
        loadPromises.push(
            loadLakeData(2, year, `${baseUrl}/sister_lakes/boundaries/${year}.json`)
        );
    }
    
    await Promise.all(loadPromises);
    console.log("所有数据加载完成");
}

// 加载单个湖泊的数据
async function loadLakeData(lakeId, year, filePath) {
    try {
        console.log(`尝试加载: ${filePath}`);
        const response = await fetch(filePath);
        
        if (!response.ok) {
            throw new Error(`HTTP错误: ${response.status}`);
        }
        
        const data = await response.json();
        
        // 检查数据格式并转换
        let geoData;
        if (data.features && Array.isArray(data.features) && data.features[0] && data.features[0].geometry && data.features[0].geometry.rings) {
            // 这是Esri JSON格式，需要转换
            geoData = esriJsonToGeoJSON(data);
            console.log(`检测到Esri JSON格式，已转换`);
        } else if (data.type === "FeatureCollection" && data.features) {
            // 这是GeoJSON格式，直接使用
            geoData = data;
            console.log(`检测到GeoJSON格式`);
        } else {
            console.warn(`未知的数据格式:`, data);
            geoData = {type: "FeatureCollection", features: []};
        }
        
        // 存储边界数据
        waterBoundaries[lakeId][year] = geoData;
        
        // 计算面积
        let area = 0;
        if (geoData.features && geoData.features.length > 0) {
            area = calculateAreaFromGeoJSON(geoData);
        }
        
        // 存储水体数据
        waterData[lakeId][year] = {
            area: area,
            color: getColorByYear(year)
        };
        
        console.log(`加载成功: 湖泊 ${lakeId}, 年份 ${year}, 面积 ${area.toFixed(1)} km²`);
        
    } catch (error) {
        console.error(`加载失败: ${filePath}`, error);
        // 创建空数据
        waterBoundaries[lakeId][year] = {type: "FeatureCollection", features: []};
        waterData[lakeId][year] = {
            area: 0,
            color: getColorByYear(year)
        };
    }
}

// Esri JSON 转 GeoJSON 转换函数
function esriJsonToGeoJSON(esriJson) {
    if (!esriJson || !esriJson.features) {
        return {type: "FeatureCollection", features: []};
    }
    
    const geoJSON = {
        type: "FeatureCollection",
        features: []
    };
    
    esriJson.features.forEach(esriFeature => {
        const geoFeature = {
            type: "Feature",
            properties: {...esriFeature.attributes},
            geometry: {
                type: "Polygon",
                coordinates: []
            }
        };
        
        // 转换几何数据
        if (esriFeature.geometry && esriFeature.geometry.rings) {
            geoFeature.geometry.coordinates = esriFeature.geometry.rings;
        }
        
        geoJSON.features.push(geoFeature);
    });
    
    return geoJSON;
}

// 从GeoJSON计算面积
function calculateAreaFromGeoJSON(geoData) {
    let totalArea = 0;
    
    if (geoData.features) {
        geoData.features.forEach(feature => {
            if (feature.geometry && feature.geometry.type === 'Polygon') {
                totalArea += calculatePolygonArea(feature.geometry.coordinates[0]);
            } else if (feature.geometry && feature.geometry.type === 'MultiPolygon') {
                feature.geometry.coordinates.forEach(polygon => {
                    totalArea += calculatePolygonArea(polygon[0]);
                });
            }
        });
    }
    
    return totalArea;
}

// 计算多边形面积（使用球面几何）
function calculatePolygonArea(coordinates) {
    let area = 0;
    const len = coordinates.length;
    
    if (len > 2) {
        for (let i = 0; i < len; i++) {
            const p1 = coordinates[i];
            const p2 = coordinates[(i + 1) % len];
            
            area += (p2[0] - p1[0]) * (p2[1] + p1[1]);
        }
        
        // 转换为平方公里（近似值）
        area = Math.abs(area) * 111.32 * 111.32 * 0.5;
    }
    
    return area;
}

// 页面加载完成后初始化
window.addEventListener('load', function() {
    init();
});