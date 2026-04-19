/*

    Author: Jeremy St Pierre #301540695

*/

const file = './Resume_food_order_3.csv';

class Order {
    constructor(orderId, customerId, restaurantName, cuisineType, orderCost, weekDay, rating, foodPrepTime, deliveryTime) {
        this.orderId = orderId;
        this.customerId = customerId;
        this.restaurantName = restaurantName;
        this.cuisineType = cuisineType;
        this.orderCost = orderCost;
        this.weekDay = weekDay;
        this.rating = rating;
        this.foodPrepTime = foodPrepTime;
        this.deliveryTime = deliveryTime;
    }
}

allOrders = [];

async function getCsv(csv) {
    let obj = await fetch(csv);
    let txt = await obj.text();
    console.log(obj);
    return parseData(txt);
}

function normalizeClean(dataArray) {
    //remove duplicates
    let dupesRemoved = dataArray.filter((obj, index, self) =>
        index === self.findIndex((t) => t.orderId === obj.orderId)
    );
    //remove missing entries
    let missingRemoved = dupesRemoved.filter((order) => 
        !Object.values(order).some(v => v === null || v === "" || v === undefined));
        //normalizing data types
    let typeCorrected = missingRemoved.map(order => {
        order = {
            orderId: parseFloat(order.orderId),
            customerId: parseFloat(order.customerId),
            restaurantName: order.restaurantName,
            cuisineType: order.cuisineType,
            deliveryTime: parseFloat(order.deliveryTime),
            foodPrepTime: parseFloat(order.foodPrepTime),
            orderCost: parseFloat(order.orderCost),
            rating: parseFloat(order.rating),
            weekDay: order.weekDay
        }
        return order;
    });
    //mean imputation for "Not Given" ratings
    let tot = 0;
    for (let i = 0; i < typeCorrected.length; i++) {
        if (!isNaN(typeCorrected[i].rating)) {
            tot += typeCorrected[i].rating;
        }
    }
    let mean = tot / typeCorrected.length;
    let changed = 0;
    let meanImputed = typeCorrected.map(order => {
        if (isNaN(order.rating)) {
            order.rating = Math.trunc(mean);
            changed++;
        }
        return order;
    });
    return meanImputed;
}

function parseData(data) {
    let lines = data.split('\n');
    for (let i = 0; i < lines.length; i++) {
        let cells = lines[i].split(',');
        let newOrder = new Order(
            cells[0],
            cells[1], 
            cells[2], 
            cells[3], 
            cells[4], 
            cells[5],
            cells[6],
            cells[7],
            cells[8]
        );
        allOrders.push(newOrder);
    }
    console.log(normalizeClean(allOrders));
    console.log(
        linearRegression(
            sortOrders(normalizeClean(allOrders)).ratings,
            sortOrders(normalizeClean(allOrders)).orderIds
        )
        //implement charts here instead of console.log!!!!
    );
    console.log(sortOrders(normalizeClean(allOrders)));
    buildCharts(sortOrders(normalizeClean(allOrders)));

    // NOW IM GETTING SOMEHWERE!!!
    return normalizeClean(allOrders);
}

function linearRegression(x,y) {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, x, i) => sum + x * y [i], 0);
    const sumX2 = x.reduce((sum, x) => sum + x * x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    return {
        predict: (x) => slope * x + intercept,
        slope: slope,
        intercept: intercept
    };
}

getCsv(file);

function findAvgCost(data) {

}

function sortOrders(foodData) {
    let allOrderIds =[];
    let allRatings = [];
    let allPrepTimes = [];
    let allDeliveryTimes = [];
    let allRestaurantNames = [];
    let allOrderCosts = [];
    let restaurants = [];
    let restaurantNames = []; //unique restaurant names

    for (let i = 1; i < foodData.length; i++) {
        allOrderIds.push(foodData[i].orderId);
        allRatings.push(foodData[i].rating);
        allPrepTimes.push(foodData[i].foodPrepTime);
        allDeliveryTimes.push(foodData[i].deliveryTime);
        allOrderCosts.push(foodData[i].orderCost);
        allRestaurantNames.push(foodData[i].restaurantName);
        //sorting for the bar chart
        if (!restaurantNames.includes(foodData[i].restaurantName)) {
            restaurantNames.push(foodData[i].restaurantName);
        }
    }
   for (let i=0; i < restaurantNames.length; i++) {
        restOrders = 0;
        let cost = 0;
        for (let j = 0; j < foodData.length; j++) {
            if (foodData[j].restaurantName == restaurantNames[i]) {
                //console.log('order cost: ' + foodData[j].orderCost);
                cost = cost + foodData[j].orderCost;
                restOrders++;
            }
        }
        //console.log (restaurantNames[i] + ': ' + cost + ' - ' + restOrders);
        let avg = cost / restOrders;
        restaurants.push({
            name: restaurantNames[i],
            avgCost: avg
        });
    }
    return {
        orderIds : allOrderIds,
        ratings: allRatings,
        foodPrepTimes: allPrepTimes,
        deliveryTimes: allDeliveryTimes,
        restaurantNames: allRestaurantNames,
        orderCosts: allOrderCosts,
        restaurants: restaurants
    };
}

function buildCharts(data) {
    console.log(linearRegression(data.ratings, data.orderIds));
    console.log(data);
    // sorting data for the scatter chart
    let sortedScatterDataXY = [];
    for (let i = 0; i < data.foodPrepTimes.length; i++) {
        sortedScatterDataXY.push(
            { 
                x: data.foodPrepTimes[i],
                y: data.deliveryTimes[i],
            }
        );
    }
    let predictedTimes = [];
    for (let i= 0; i < data.foodPrepTimes.length; i++) {
        predictedTimes.push(
            {
                x: linearRegression(data.foodPrepTimes, data.deliveryTimes).predict(data.foodPrepTimes[i]),
                y: linearRegression(data.foodPrepTimes, data.deliveryTimes).predict(data.deliveryTimes[i])
            }
        )
    };
    console.log(sortedScatterDataXY);
    console.log(predictedTimes);
    //actually building the charts with chart.js
    new Chart(document.getElementById('model-one'), {
        type: 'line',
        data: {
            labels: ['Order ID', 'Rating'],
            datasets: [
                {
                    label: 'Ratings',
                    data: data.ratings
                },
                {
                    label: 'Order IDs',
                    data: data.orderIds
                },
                {
                    label: 'Predicted Relationship',
                    data: [linearRegression(data.ratings, data.orderIds).slope, linearRegression(data.ratings, data.orderIds).intercept]
                }
            ]
        },
        options: {

        }
    });
    new Chart(document.getElementById('model-two'), {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Delivery Times vs. Prep Times',
                data: sortedScatterDataXY
            },
            {
                label: 'Predicted Time',
                data: predictedTimes
            }]
        },
        options: {
            title: {
                display: true,
                text: 'Delivery Times vs Food Prep Times'
            },
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Food Prep Time (minutes)'
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Delivery Time (minutes)'
                    }
                }
            }
        }
    });
    new Chart(document.getElementById('model-three'), {
        type: 'bar',
        data: {
            labels: data.restaurants.map(r => r.name),
            datasets: [
                {
                    label: "Average Cost",
                    data: data.restaurants.map(r => r.avgCost)
                }
            ]
        },
        options: {

        }
    });

}
