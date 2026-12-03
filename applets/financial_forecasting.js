let forecast = null;
let dates = [];
let date_texts = [];
let balance = [];
let income_total = [];
let spending_total = [];
let item_totals = [];
let lowest_index = 0;
let current_view = "chart";
let chart_canvas;

let editing_kind = "";
let editing_index = -1;
let editing_months = [];
let dragging_month = -1;
let editor_top_value = 1000;

let month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
let weekday_names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
let net_color = [2, 83, 115];
let income_color = [46, 139, 64];
let spending_color = [200, 55, 45];

function setup() {
    chart_canvas = createCanvas(document.getElementById("chartHolder").clientWidth, chart_height());
    chart_canvas.parent("chartHolder");
    textFont("Space Grotesk");

    let saved_text = localStorage.getItem("forecastData");
    if (saved_text) {
        forecast = JSON.parse(saved_text);
    } else {
        forecast = example_forecast();
    }
    fill_settings();
    refresh_everything();
}

function chart_height() {
    if (windowWidth < 650) {
        return 320;
    }
    return 430;
}

function windowResized() {
    if (editing_kind == "recurring") {
        resizeCanvas(document.getElementById("editorChartHolder").clientWidth, 260);
    } else {
        resizeCanvas(document.getElementById("chartHolder").clientWidth, chart_height());
    }
}

function example_forecast() {
    let example = { start_date: "2027-01-01", end_date: "2027-12-31", starting_balance: 14000, recurring: [], one_time: [] };
    example.recurring.push({ name: "Tutoring", type: "income", schedule: "weekly", weekday: 1, day: 1, first_date: "2027-01-01", every_n: 7, months: [3200, 3200, 3200, 3200, 3000, 0, 0, 0, 0, 0, 0, 0] });
    example.recurring.push({ name: "Salary", type: "income", schedule: "biweekly", weekday: 5, day: 1, first_date: "2027-07-09", every_n: 14, months: [0, 0, 0, 0, 0, 0, 7400, 7400, 7400, 7400, 7400, 7400] });
    example.recurring.push({ name: "Rent", type: "cost", schedule: "monthly_on_day", weekday: 1, day: 1, first_date: "2027-01-01", every_n: 30, months: [1600, 1600, 1600, 1600, 1600, 1600, 2300, 2300, 2300, 2300, 2300, 2300] });
    example.recurring.push({ name: "Living", type: "cost", schedule: "weekly", weekday: 6, day: 1, first_date: "2027-01-01", every_n: 7, months: [1100, 1100, 1100, 1100, 1100, 1300, 1400, 1400, 1400, 1400, 1400, 1700] });
    example.recurring.push({ name: "Loan", type: "cost", schedule: "monthly_on_day", weekday: 1, day: 15, first_date: "2027-01-01", every_n: 30, months: [0, 0, 0, 0, 0, 0, 0, 900, 900, 900, 900, 900] });
    example.one_time.push({ name: "Spring tuition", type: "cost", amount: 9500, date: "2027-01-12" });
    example.one_time.push({ name: "Motorcycle repair", type: "cost", amount: 2400, date: "2027-04-08" });
    example.one_time.push({ name: "Move", type: "cost", amount: 3800, date: "2027-06-10" });
    example.one_time.push({ name: "Deposit returned", type: "income", amount: 1600, date: "2027-06-28" });
    example.one_time.push({ name: "Signing bonus", type: "income", amount: 5000, date: "2027-07-23" });
    example.one_time.push({ name: "Holiday travel", type: "cost", amount: 2100, date: "2027-12-16" });
    return example;
}

function refresh_everything() {
    run_forecast();
    fill_lists();
    fill_analysis();
    localStorage.setItem("forecastData", JSON.stringify(forecast));
}

function fill_settings() {
    document.getElementById("startDateInput").value = forecast.start_date;
    document.getElementById("endDateInput").value = forecast.end_date;
    document.getElementById("startingBalanceInput").value = forecast.starting_balance;
}

function read_settings() {
    forecast.start_date = document.getElementById("startDateInput").value;
    forecast.end_date = document.getElementById("endDateInput").value;
    forecast.starting_balance = Number(document.getElementById("startingBalanceInput").value);
    refresh_everything();
}

function text_to_date(date_text) {
    return new Date(date_text + "T12:00:00");
}

function date_to_text(date) {
    let month_text = String(date.getMonth() + 1).padStart(2, "0");
    let day_text = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month_text + "-" + day_text;
}

function nice_date(date) {
    return month_names[date.getMonth()] + " " + date.getDate() + ", " + date.getFullYear();
}

function money_text(value) {
    let rounded = Math.round(Math.abs(value)).toLocaleString("en-US");
    if (value < -0.5) {
        return "-$" + rounded;
    }
    return "$" + rounded;
}

function payment_today(item, date, day_index) {
    let month_amount = item.months[date.getMonth()];
    if (item.schedule == "monthly_on_day" && date.getDate() == item.day) {
        return month_amount;
    }
    if (item.schedule == "monthly_last_day") {
        let tomorrow = new Date(date);
        tomorrow.setDate(date.getDate() + 1);
        if (tomorrow.getMonth() != date.getMonth()) {
            return month_amount;
        }
    }
    if (item.schedule == "biweekly") {
        let days_since_first = Math.round((date - text_to_date(item.first_date)) / 86400000);
        if (days_since_first >= 0 && days_since_first % 14 == 0) {
            return month_amount / 2;
        }
    }
    if (item.schedule == "weekly" && date.getDay() == item.weekday) {
        return month_amount / 4;
    }
    if (item.schedule == "daily") {
        return month_amount / 30.44;
    }
    if (item.schedule == "every_n_days" && day_index % item.every_n == 0) {
        return month_amount * item.every_n / 30.44;
    }
    return 0;
}

function run_forecast() {
    dates = [];
    date_texts = [];
    balance = [];
    income_total = [];
    spending_total = [];
    item_totals = [];
    for (let i = 0; i < forecast.recurring.length; i++) {
        item_totals.push(0);
    }

    let money = forecast.starting_balance;
    let income_so_far = 0;
    let spending_so_far = 0;
    let date = text_to_date(forecast.start_date);
    let end_date = text_to_date(forecast.end_date);
    let day_index = 0;
    while (date <= end_date && day_index < 3700) {
        let today_text = date_to_text(date);
        for (let i = 0; i < forecast.recurring.length; i++) {
            let item = forecast.recurring[i];
            let paid = payment_today(item, date, day_index);
            item_totals[i] += paid;
            if (item.type == "income") {
                money += paid;
                income_so_far += paid;
            } else {
                money -= paid;
                spending_so_far += paid;
            }
        }
        for (let i = 0; i < forecast.one_time.length; i++) {
            let item = forecast.one_time[i];
            if (item.date == today_text && item.type == "income") {
                money += item.amount;
                income_so_far += item.amount;
            } else if (item.date == today_text) {
                money -= item.amount;
                spending_so_far += item.amount;
            }
        }
        dates.push(new Date(date));
        date_texts.push(today_text);
        balance.push(money);
        income_total.push(income_so_far);
        spending_total.push(spending_so_far);
        date.setDate(date.getDate() + 1);
        day_index++;
    }

    lowest_index = 0;
    for (let i = 0; i < balance.length; i++) {
        if (balance[i] < balance[lowest_index]) {
            lowest_index = i;
        }
    }

    let summary = "";
    if (balance.length > 0) {
        summary = "Start " + money_text(forecast.starting_balance) + " · Low " + money_text(balance[lowest_index]) + " on " + nice_date(dates[lowest_index]) + " · End " + money_text(balance[balance.length - 1]);
    }
    document.getElementById("summaryLine").textContent = summary;
}

function schedule_text(item) {
    if (item.schedule == "monthly_on_day") {
        return "monthly on day " + item.day;
    }
    if (item.schedule == "monthly_last_day") {
        return "last day of each month";
    }
    if (item.schedule == "biweekly") {
        return "every two weeks from " + nice_date(text_to_date(item.first_date));
    }
    if (item.schedule == "weekly") {
        return "every " + weekday_names[item.weekday];
    }
    if (item.schedule == "daily") {
        return "daily";
    }
    return "every " + item.every_n + " days";
}

function average_month(item) {
    let total = 0;
    for (let i = 0; i < 12; i++) {
        total += item.months[i];
    }
    return total / 12;
}

function safe_text(text_value) {
    return String(text_value).replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function fill_lists() {
    let recurring_html = "";
    for (let i = 0; i < forecast.recurring.length; i++) {
        let item = forecast.recurring[i];
        recurring_html += "<div class='itemRow'><div><b>" + safe_text(item.name) + "</b><br><span class='" + item.type + "Text'>" + (item.type == "income" ? "Income" : "Cost") + "</span>, " + schedule_text(item) + ", about " + money_text(average_month(item)) + " a month</div>";
        recurring_html += "<div class='itemButtons'><button class='toolButton light' onclick='edit_recurring(" + i + ")'>Edit</button><button class='toolButton light' onclick='delete_item(\"recurring\", " + i + ")'>Delete</button></div></div>";
    }
    document.getElementById("recurringList").innerHTML = recurring_html;

    let one_time_html = "";
    for (let i = 0; i < forecast.one_time.length; i++) {
        let item = forecast.one_time[i];
        one_time_html += "<div class='itemRow'><div><b>" + safe_text(item.name) + "</b><br><span class='" + item.type + "Text'>" + (item.type == "income" ? "Income" : "Cost") + "</span>, " + money_text(item.amount) + " on " + nice_date(text_to_date(item.date)) + "</div>";
        one_time_html += "<div class='itemButtons'><button class='toolButton light' onclick='edit_one_time(" + i + ")'>Edit</button><button class='toolButton light' onclick='delete_item(\"one_time\", " + i + ")'>Delete</button></div></div>";
    }
    document.getElementById("oneTimeList").innerHTML = one_time_html;
}

function fill_analysis() {
    if (balance.length == 0) {
        document.getElementById("analysisPanel").innerHTML = "<p>Set a start date before the end date to see the analysis.</p>";
        return;
    }
    let final_balance = balance[balance.length - 1];
    let months_covered = dates.length / 30.44;
    let average_income = income_total[income_total.length - 1] / months_covered;
    let average_spending = spending_total[spending_total.length - 1] / months_covered;
    let needed_to_start = Math.max(0, forecast.starting_balance - balance[lowest_index]);

    let analysis_html = "<h2>Summary</h2><table class='forecastTable'>";
    analysis_html += "<tr><td>Starting balance</td><td>" + money_text(forecast.starting_balance) + "</td></tr>";
    analysis_html += "<tr><td>Final balance</td><td>" + money_text(final_balance) + "</td></tr>";
    analysis_html += "<tr><td>Net change</td><td>" + money_text(final_balance - forecast.starting_balance) + "</td></tr>";
    analysis_html += "<tr><td>Lowest balance</td><td>" + money_text(balance[lowest_index]) + " on " + nice_date(dates[lowest_index]) + "</td></tr>";
    analysis_html += "<tr><td>Starting balance needed to never go below $0</td><td>" + money_text(needed_to_start) + "</td></tr>";
    analysis_html += "<tr><td>Average income per month</td><td>" + money_text(average_income) + "</td></tr>";
    analysis_html += "<tr><td>Average spending per month</td><td>" + money_text(average_spending) + "</td></tr>";
    analysis_html += "<tr><td>Average net per month</td><td>" + money_text(average_income - average_spending) + "</td></tr>";
    analysis_html += "</table>";

    analysis_html += "<h2 class='secondHeading'>Recurring</h2><table class='forecastTable'><tr><th>Name</th><th>Type</th><th>Per month</th><th>Total</th></tr>";
    for (let i = 0; i < forecast.recurring.length; i++) {
        let item = forecast.recurring[i];
        analysis_html += "<tr><td>" + safe_text(item.name) + "</td><td class='" + item.type + "Text'>" + (item.type == "income" ? "Income" : "Cost") + "</td><td>" + money_text(average_month(item)) + "</td><td>" + money_text(item_totals[i]) + "</td></tr>";
    }
    analysis_html += "</table>";

    analysis_html += "<h2 class='secondHeading'>One-time events</h2><table class='forecastTable'><tr><th>Name</th><th>Type</th><th>Amount</th><th>Date</th></tr>";
    for (let i = 0; i < forecast.one_time.length; i++) {
        let item = forecast.one_time[i];
        analysis_html += "<tr><td>" + safe_text(item.name) + "</td><td class='" + item.type + "Text'>" + (item.type == "income" ? "Income" : "Cost") + "</td><td>" + money_text(item.amount) + "</td><td>" + nice_date(text_to_date(item.date)) + "</td></tr>";
    }
    analysis_html += "</table>";
    document.getElementById("analysisPanel").innerHTML = analysis_html;
}

function show_view(view_name) {
    current_view = view_name;
    document.getElementById("chartPanel").hidden = view_name != "chart";
    document.getElementById("analysisPanel").hidden = view_name != "analysis";
    document.getElementById("chartTab").className = view_name == "chart" ? "toolButton" : "toolButton light";
    document.getElementById("analysisTab").className = view_name == "analysis" ? "toolButton" : "toolButton light";
    if (view_name == "chart" && editing_kind == "") {
        resizeCanvas(document.getElementById("chartHolder").clientWidth, chart_height());
    }
}

function delete_item(list_name, index) {
    if (confirm("Delete " + forecast[list_name][index].name + "?")) {
        forecast[list_name].splice(index, 1);
        refresh_everything();
    }
}

function edit_recurring(index) {
    let item = { name: "", type: "cost", schedule: "monthly_on_day", weekday: 1, day: 1, first_date: forecast.start_date, every_n: 7, months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
    if (index >= 0) {
        item = forecast.recurring[index];
    }
    editing_kind = "recurring";
    editing_index = index;
    editing_months = item.months.slice();
    editor_top_value = editor_scale();
    document.getElementById("editorTitle").textContent = index >= 0 ? "Edit recurring item" : "New recurring item";
    document.getElementById("nameInput").value = item.name;
    document.getElementById("typeInput").value = item.type;
    document.getElementById("scheduleInput").value = item.schedule;
    document.getElementById("dayInput").value = item.day;
    document.getElementById("firstDateInput").value = item.first_date;
    document.getElementById("weekdayInput").value = item.weekday;
    document.getElementById("everyNInput").value = item.every_n;
    document.getElementById("allMonthsInput").value = "";
    open_editor();
    chart_canvas.parent("editorChartHolder");
    resizeCanvas(document.getElementById("editorChartHolder").clientWidth, 260);
}

function edit_one_time(index) {
    let item = { name: "", type: "cost", amount: 0, date: forecast.start_date };
    if (index >= 0) {
        item = forecast.one_time[index];
    }
    editing_kind = "one_time";
    editing_index = index;
    document.getElementById("editorTitle").textContent = index >= 0 ? "Edit one-time event" : "New one-time event";
    document.getElementById("nameInput").value = item.name;
    document.getElementById("typeInput").value = item.type;
    document.getElementById("amountInput").value = item.amount;
    document.getElementById("dateInput").value = item.date;
    open_editor();
}

function open_editor() {
    document.getElementById("editorPanel").hidden = false;
    document.getElementById("chartPanel").hidden = true;
    document.getElementById("analysisPanel").hidden = true;
    document.getElementById("itemsPanel").hidden = true;
    show_schedule_fields();
    window.scrollTo(0, 0);
}

function show_schedule_fields() {
    let schedule = document.getElementById("scheduleInput").value;
    let is_recurring = editing_kind == "recurring";
    document.getElementById("scheduleField").hidden = !is_recurring;
    document.getElementById("monthsArea").hidden = !is_recurring;
    document.getElementById("dayField").hidden = !is_recurring || schedule != "monthly_on_day";
    document.getElementById("firstDateField").hidden = !is_recurring || schedule != "biweekly";
    document.getElementById("weekdayField").hidden = !is_recurring || schedule != "weekly";
    document.getElementById("everyNField").hidden = !is_recurring || schedule != "every_n_days";
    document.getElementById("amountField").hidden = is_recurring;
    document.getElementById("dateField").hidden = is_recurring;
}

function finish_editing() {
    let name = document.getElementById("nameInput").value.trim();
    if (name == "") {
        name = "Untitled";
    }
    let type = document.getElementById("typeInput").value;
    if (editing_kind == "recurring") {
        let item = { name: name, type: type, schedule: document.getElementById("scheduleInput").value, weekday: Number(document.getElementById("weekdayInput").value), day: Number(document.getElementById("dayInput").value) || 1, first_date: document.getElementById("firstDateInput").value || forecast.start_date, every_n: Math.max(1, Number(document.getElementById("everyNInput").value) || 1), months: editing_months };
        if (editing_index >= 0) {
            forecast.recurring[editing_index] = item;
        } else {
            forecast.recurring.push(item);
        }
    } else {
        let item = { name: name, type: type, amount: Math.abs(Number(document.getElementById("amountInput").value)), date: document.getElementById("dateInput").value || forecast.start_date };
        if (editing_index >= 0) {
            forecast.one_time[editing_index] = item;
        } else {
            forecast.one_time.push(item);
        }
    }
    close_editor();
    refresh_everything();
}

function close_editor() {
    editing_kind = "";
    dragging_month = -1;
    document.getElementById("editorPanel").hidden = true;
    document.getElementById("itemsPanel").hidden = false;
    chart_canvas.parent("chartHolder");
    show_view(current_view);
}

function set_all_months() {
    let value = Math.abs(Number(document.getElementById("allMonthsInput").value));
    for (let i = 0; i < 12; i++) {
        editing_months[i] = value;
    }
    editor_top_value = editor_scale();
}

function save_file() {
    let file_blob = new Blob([JSON.stringify(forecast, null, 2)], { type: "application/json" });
    let download_link = document.createElement("a");
    download_link.href = URL.createObjectURL(file_blob);
    download_link.download = "forecast.json";
    download_link.click();
}

function load_file(file_input) {
    let reader = new FileReader();
    reader.onload = function () {
        forecast = JSON.parse(reader.result);
        fill_settings();
        refresh_everything();
    };
    reader.readAsText(file_input.files[0]);
    file_input.value = "";
}

function load_example() {
    if (confirm("Replace your forecast with the example?")) {
        forecast = example_forecast();
        fill_settings();
        refresh_everything();
    }
}

function new_forecast() {
    if (confirm("Start a new, empty forecast?")) {
        forecast = { start_date: forecast.start_date, end_date: forecast.end_date, starting_balance: 0, recurring: [], one_time: [] };
        fill_settings();
        refresh_everything();
    }
}

function nice_step(range) {
    let rough_step = range / 5;
    let magnitude = pow(10, floor(log(rough_step) / log(10)));
    if (rough_step / magnitude < 1.5) {
        return magnitude;
    }
    if (rough_step / magnitude < 3.5) {
        return magnitude * 2;
    }
    if (rough_step / magnitude < 7.5) {
        return magnitude * 5;
    }
    return magnitude * 10;
}

function editor_scale() {
    let top_value = 500;
    for (let i = 0; i < 12; i++) {
        top_value = Math.max(top_value, editing_months[i] * 1.5);
    }
    let step = nice_step(top_value);
    return ceil(top_value / step) * step;
}

function draw() {
    background(255);
    if (editing_kind == "recurring") {
        draw_month_editor();
    } else {
        draw_chart();
    }
}

function draw_chart() {
    if (balance.length < 2) {
        fill(90);
        noStroke();
        textAlign(CENTER, CENTER);
        textSize(16);
        text("Set a start date before the end date to see the forecast.", width / 2, height / 2);
        return;
    }

    let left = 72;
    let right = width - 16;
    let top = 44;
    let bottom = height - 34;
    let lowest_value = Math.min(0, Math.min(...balance));
    let highest_value = Math.max(Math.max(...balance), income_total[income_total.length - 1], spending_total[spending_total.length - 1]);
    if (highest_value - lowest_value < 100) {
        highest_value = lowest_value + 1000;
    }
    let step = nice_step(highest_value - lowest_value);
    lowest_value = floor(lowest_value / step) * step;
    highest_value = ceil(highest_value / step) * step;

    textSize(12);
    for (let value = lowest_value; value <= highest_value + step / 2; value += step) {
        let y = map(value, lowest_value, highest_value, bottom, top);
        stroke(value == 0 ? 120 : 228);
        strokeWeight(value == 0 ? 1.5 : 1);
        line(left, y, right, y);
        noStroke();
        fill(90);
        textAlign(RIGHT, CENTER);
        text(money_text(value), left - 8, y);
    }

    let label_every = width < 650 ? 2 : 1;
    let month_count = 0;
    for (let i = 0; i < dates.length; i++) {
        if (dates[i].getDate() == 1 || i == 0) {
            let x = map(i, 0, dates.length - 1, left, right);
            stroke(236);
            strokeWeight(1);
            line(x, top, x, bottom);
            if (month_count % label_every == 0) {
                noStroke();
                fill(90);
                textAlign(CENTER, TOP);
                text(month_names[dates[i].getMonth()], x, bottom + 8);
            }
            month_count++;
        }
    }

    draw_series(income_total, income_color, left, right, top, bottom, lowest_value, highest_value);
    draw_series(spending_total, spending_color, left, right, top, bottom, lowest_value, highest_value);
    draw_series(balance, net_color, left, right, top, bottom, lowest_value, highest_value);

    for (let i = 0; i < forecast.one_time.length; i++) {
        let item = forecast.one_time[i];
        let index = date_texts.indexOf(item.date);
        if (index < 0) {
            continue;
        }
        let x = map(index, 0, dates.length - 1, left, right);
        let y = map(balance[index], lowest_value, highest_value, bottom, top);
        stroke(0);
        strokeWeight(1);
        if (item.type == "income") {
            fill(income_color[0], income_color[1], income_color[2]);
            triangle(x, y - 12, x - 6, y - 2, x + 6, y - 2);
        } else {
            fill(spending_color[0], spending_color[1], spending_color[2]);
            triangle(x, y + 12, x - 6, y + 2, x + 6, y + 2);
        }
    }

    let low_x = map(lowest_index, 0, dates.length - 1, left, right);
    let low_y = map(balance[lowest_index], lowest_value, highest_value, bottom, top);
    stroke(0);
    strokeWeight(1.5);
    fill(255);
    circle(low_x, low_y, 11);

    if (width < 650) {
        draw_legend_item("Net", net_color, 16);
        draw_legend_item("Income", income_color, 84);
        draw_legend_item("Spending", spending_color, 172);
    } else {
        draw_legend_item("Net balance", net_color, 16);
        draw_legend_item("Total income", income_color, 136);
        draw_legend_item("Total spending", spending_color, 262);
    }

    if (mouseX > left && mouseX < right && mouseY > top && mouseY < bottom) {
        let index = round(map(mouseX, left, right, 0, dates.length - 1));
        let x = map(index, 0, dates.length - 1, left, right);
        stroke(0, 60);
        strokeWeight(1);
        line(x, top, x, bottom);
        let tooltip_lines = [nice_date(dates[index]), "Net " + money_text(balance[index]), "Income " + money_text(income_total[index]), "Spending " + money_text(spending_total[index])];
        let box_x = x + 12;
        if (box_x + 170 > width) {
            box_x = x - 182;
        }
        fill(255);
        stroke(0);
        strokeWeight(2);
        rect(box_x, top + 6, 170, 86, 8);
        noStroke();
        textAlign(LEFT, TOP);
        textSize(13);
        for (let i = 0; i < tooltip_lines.length; i++) {
            fill(i == 0 ? 0 : 60);
            text(tooltip_lines[i], box_x + 10, top + 14 + i * 19);
        }
    }
}

function draw_series(values, series_color, left, right, top, bottom, lowest_value, highest_value) {
    noFill();
    stroke(series_color[0], series_color[1], series_color[2]);
    strokeWeight(2.5);
    beginShape();
    for (let i = 0; i < values.length; i++) {
        vertex(map(i, 0, values.length - 1, left, right), map(values[i], lowest_value, highest_value, bottom, top));
    }
    endShape();
}

function draw_legend_item(label, series_color, x) {
    stroke(series_color[0], series_color[1], series_color[2]);
    strokeWeight(3);
    line(x, 18, x + 22, 18);
    noStroke();
    fill(40);
    textAlign(LEFT, CENTER);
    textSize(13);
    text(label, x + 28, 18);
}

function draw_month_editor() {
    let left = 66;
    let right = width - 24;
    let top = 24;
    let bottom = height - 34;
    let is_income = document.getElementById("typeInput").value == "income";
    let line_color = is_income ? income_color : spending_color;

    if (dragging_month >= 0) {
        let new_value = map(mouseY, bottom, top, 0, editor_top_value);
        new_value = constrain(round(new_value / 10) * 10, 0, editor_top_value);
        editing_months[dragging_month] = new_value;
    }

    let step = nice_step(editor_top_value);
    textSize(12);
    for (let value = 0; value <= editor_top_value + step / 2; value += step) {
        let y = map(value, 0, editor_top_value, bottom, top);
        stroke(228);
        strokeWeight(1);
        line(left, y, right, y);
        noStroke();
        fill(90);
        textAlign(RIGHT, CENTER);
        text(money_text(value), left - 8, y);
    }

    noFill();
    stroke(line_color[0], line_color[1], line_color[2]);
    strokeWeight(2.5);
    beginShape();
    for (let month = 0; month < 12; month++) {
        vertex(map(month, 0, 11, left + 12, right - 12), map(editing_months[month], 0, editor_top_value, bottom, top));
    }
    endShape();

    for (let month = 0; month < 12; month++) {
        let x = map(month, 0, 11, left + 12, right - 12);
        let y = map(editing_months[month], 0, editor_top_value, bottom, top);
        stroke(0);
        strokeWeight(2);
        fill(month == dragging_month ? 255 : color(line_color[0], line_color[1], line_color[2]));
        circle(x, y, 16);
        noStroke();
        fill(90);
        textAlign(CENTER, TOP);
        if (width < 650) {
            text(month_names[month].charAt(0), x, bottom + 8);
        } else {
            text(month_names[month], x, bottom + 8);
        }
        if (width > 650 || month == dragging_month) {
            fill(0);
            textAlign(CENTER, BOTTOM);
            text(money_text(editing_months[month]), x, y - 12);
        }
    }
}

function mousePressed() {
    if (editing_kind != "recurring" || mouseX < 0 || mouseX > width || mouseY < 0 || mouseY > height) {
        return;
    }
    let left = 66;
    let right = width - 24;
    let top = 24;
    let bottom = height - 34;
    let closest_distance = 40;
    for (let month = 0; month < 12; month++) {
        let x = map(month, 0, 11, left + 12, right - 12);
        let y = map(editing_months[month], 0, editor_top_value, bottom, top);
        if (dist(mouseX, mouseY, x, y) < closest_distance) {
            closest_distance = dist(mouseX, mouseY, x, y);
            dragging_month = month;
        }
    }
}

function mouseReleased() {
    if (dragging_month >= 0) {
        dragging_month = -1;
        editor_top_value = editor_scale();
    }
}

function touchMoved() {
    if (dragging_month >= 0) {
        return false;
    }
}
