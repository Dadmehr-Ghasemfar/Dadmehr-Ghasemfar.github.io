var background_ID = localStorage.getItem("backgroundMode") || "stripes";
var run_once = false;

backR = 255;
backG = 255;
backB = 255;

C1 = { r: 71, g: 122, b: 145 };
C2 = { r: 169, g: 205, b: 212 };
C3 = { r: 214, g: 170, b: 88 };
C4 = { r: 225, g: 235, b: 240 };

function setup() {
    canvas = createCanvas(windowWidth, windowHeight);
    canvas.position(0, 0);
    canvas.style("z-index", "-1");
}

function draw() {
    if (background_ID == "focus") {
        background_2();
    } else if (background_ID == "bubbles") {
        background_3();
    } else if (background_ID == "rectangles") {
        background_4();
    } else if (background_ID == "flow") {
        background_5();
    } else if (background_ID == "ripples") {
        background_7();
    } else if (background_ID == "maze") {
        background_8();
    } else {
        background_1();
    }
}

function windowResized() {
    if (windowWidth != width || windowHeight > height) {
        resizeCanvas(windowWidth, windowHeight);
        if (background_ID != "stripes" && background_ID != "bubbles") {
            run_once = false;
        }
    }
}

function setBackgroundMode(mode) {
    localStorage.setItem("backgroundMode", mode);
    background_ID = mode;
    run_once = false;
}

function pick_color_random(color_indx) {
    if (color_indx <= 0.25) {
        return [C1.r, C1.g, C1.b];
    } else if (color_indx <= 0.5) {
        return [C2.r, C2.g, C2.b];
    } else if (color_indx <= 0.75) {
        return [C3.r, C3.g, C3.b];
    } else {
        return [C4.r, C4.g, C4.b];
    }
}

function background_1() {
    background(backR, backG, backB);

    if (run_once == false) {
        points = new Array();
        num_points = map(windowWidth, 0, 2000, 0, 70);
        for (i = 0; i < num_points; i++) {
            points.push(create_random_point());
        }
        run_once = true;
    } else {
        for (i = 0; i < points.length; i++) {
            t = points[i];
            strokeWeight(t.radius);

            stroke(t.r, t.g, t.b, 250);
            line(t.x, t.y, t.x, t.y - t.tail_len * 0.333);

            stroke(t.r, t.g, t.b, 150);
            line(t.x, t.y, t.x, t.y - t.tail_len * 0.666);

            stroke(t.r, t.g, t.b, 50);
            line(t.x, t.y, t.x, t.y - t.tail_len * 0.999);

            t.y += t.velocity;
            if (t.y > windowHeight) {
                points[i] = create_random_point();
            }
        }
    }
}

function create_random_point() {
    random_point = { x: random(0, windowWidth), y: -50, radius: random() * 20 + 10, velocity: random() * 0.85 + 0.15, color_indx: random(), tail_len: random() * 200 + 100 };
    random_color = pick_color_random(random_point.color_indx);
    random_point.r = random_color[0];
    random_point.g = random_color[1];
    random_point.b = random_color[2];
    return random_point;
}

function background_2() {
    if (run_once == false) {
        background(backR, backG, backB);
        max_radius_circle = map(windowWidth, 100, 2000, 50, 100);
        photo_number = floor(random(1, 8));
        root_folder = document.body.getAttribute("data-root") || "";
        if (windowHeight > windowWidth) {
            img = loadImage(root_folder + "images/img_vert" + photo_number + ".jpg");
        } else {
            img = loadImage(root_folder + "images/img_hor" + photo_number + ".jpg");
        }
        frame_count = 0;
        run_once = true;
    } else {
        noStroke();
        frame_count++;
        if (windowHeight > windowWidth) {
            image_scale = 1.2 * windowHeight / img.height;
        } else {
            image_scale = 1.2 * windowWidth / img.width;
        }
        x_offset = (windowWidth - img.width * image_scale) / 2;
        y_offset = (windowHeight - img.height * image_scale) / 2;
        radius_circle = max(map(frame_count, 0, 1400, max_radius_circle, 10), 10);

        for (i = 0; i <= 200; i++) {
            x = random(windowWidth * 2) - 200;
            y = random(windowHeight * 3.5) - 200;
            sample_x = (x - x_offset) / image_scale;
            sample_y = (y - y_offset) / image_scale;
            if (sample_x >= 0 && sample_x < img.width && sample_y >= 0 && sample_y < img.height) {
                c = img.get(sample_x, sample_y);
                fill(c[0], c[1], c[2], 50);
                ellipse(x, y, random(3, radius_circle));
            }
        }
    }
}

function background_3() {
    background(backR, backG, backB);

    if (run_once == false) {
        ageLim = 900;
        points = new Array();
        for (i = 0; i < 40; i++) {
            points.push(create_bubble(1));
        }
        run_once = true;
    } else {
        noStroke();
        for (i = 0; i < points.length; i++) {
            bubble = points[i];
            fill(bubble.R, bubble.G, bubble.B, 255 * (ageLim - bubble.age - 5) / ageLim);
            bubble.radius += bubble.growth;
            bubble.age++;
            ellipse(bubble.x, bubble.y, 2 * bubble.radius);

            for (j = 0; j < points.length; j++) {
                other_bubble = points[j];
                if (i != j && bubble.radius + other_bubble.radius >= dist(bubble.x, bubble.y, other_bubble.x, other_bubble.y)) {
                    bubble.growth = 0;
                    other_bubble.growth = 0;
                }
            }
            if (bubble.age >= ageLim) {
                points.splice(i, 1);
            }
        }
        points.push(create_bubble(0.2));
    }
}

function create_bubble(max_growth) {
    bubble = { x: random(0, width), y: random(0, height), growth: random(0, max_growth), radius: 0, age: 0, color_indx: random() };
    random_color = pick_color_random(bubble.color_indx);
    bubble.R = random_color[0];
    bubble.G = random_color[1];
    bubble.B = random_color[2];
    return bubble;
}

function background_4() {
    if (run_once == false) {
        rectangles = new Array();
        rectangles.push({ x: 0, y: 0, w: width, h: height, draw_x: 0, draw_y: 0, draw_w: width, draw_h: height, color_indx: random(), parent: null, merging: false, shrinking: false });
        change_timer = 0;
        run_once = true;
    }

    background(backR, backG, backB);
    stroke(backR, backG, backB);
    strokeWeight(6);
    for (i = 0; i < rectangles.length; i++) {
        rectangle = rectangles[i];
        rectangle.draw_x += (rectangle.x - rectangle.draw_x) * 0.025;
        rectangle.draw_y += (rectangle.y - rectangle.draw_y) * 0.025;
        rectangle.draw_w += (rectangle.w - rectangle.draw_w) * 0.025;
        rectangle.draw_h += (rectangle.h - rectangle.draw_h) * 0.025;
        rectangle_color = pick_color_random(rectangle.color_indx);
        fill(rectangle_color[0], rectangle_color[1], rectangle_color[2], 170);
        rect(rectangle.draw_x, rectangle.draw_y, rectangle.draw_w, rectangle.draw_h);
    }

    for (i = rectangles.length - 1; i >= 0; i--) {
        rectangle = rectangles[i];
        if (rectangle.shrinking && (rectangle.draw_w < 1 || rectangle.draw_h < 1)) {
            parent_rectangle = rectangle.parent;
            parent_rectangle.draw_x = parent_rectangle.x;
            parent_rectangle.draw_y = parent_rectangle.y;
            parent_rectangle.draw_w = parent_rectangle.w;
            parent_rectangle.draw_h = parent_rectangle.h;
            for (j = 0; j < rectangles.length; j++) {
                if (j != i && rectangles[j].parent == parent_rectangle) {
                    rectangles[j] = parent_rectangle;
                }
            }
            rectangles.splice(i, 1);
        }
    }

    change_timer++;
    if (change_timer > 19) {
        change_timer = 0;
        if (rectangles.length < 20 || (rectangles.length < 70 && random() < 0.55)) {
            split_rectangle();
        } else {
            merge_rectangles();
        }
    }
}

function split_rectangle() {
    total_area = 0;
    for (i = 0; i < rectangles.length; i++) {
        if (rectangles[i].merging == false) {
            total_area += rectangles[i].w * rectangles[i].h;
        }
    }
    pick = random(total_area);
    chosen_index = 0;
    for (i = 0; i < rectangles.length; i++) {
        if (rectangles[i].merging) {
            continue;
        }
        pick -= rectangles[i].w * rectangles[i].h;
        if (pick <= 0) {
            chosen_index = i;
            break;
        }
    }

    parent_rectangle = rectangles[chosen_index];
    if (parent_rectangle.merging || parent_rectangle.w <= 60 || parent_rectangle.h <= 60) {
        return;
    }
    split_fraction = random(0.3, 0.7);
    first_child = { x: parent_rectangle.x, y: parent_rectangle.y, w: parent_rectangle.w, h: parent_rectangle.h, draw_x: parent_rectangle.draw_x, draw_y: parent_rectangle.draw_y, draw_w: parent_rectangle.draw_w, draw_h: parent_rectangle.draw_h, color_indx: parent_rectangle.color_indx, parent: parent_rectangle, merging: false, shrinking: false };
    second_child = { x: parent_rectangle.x, y: parent_rectangle.y, w: parent_rectangle.w, h: parent_rectangle.h, draw_x: parent_rectangle.x + parent_rectangle.w, draw_y: parent_rectangle.y + parent_rectangle.h, draw_w: 0, draw_h: 0, color_indx: random(), parent: parent_rectangle, merging: false, shrinking: false };
    if (parent_rectangle.w > parent_rectangle.h) {
        first_child.w = parent_rectangle.w * split_fraction;
        second_child.x = parent_rectangle.x + first_child.w;
        second_child.w = parent_rectangle.w - first_child.w;
        second_child.draw_y = parent_rectangle.y;
        second_child.draw_h = parent_rectangle.h;
    } else {
        first_child.h = parent_rectangle.h * split_fraction;
        second_child.y = parent_rectangle.y + first_child.h;
        second_child.h = parent_rectangle.h - first_child.h;
        second_child.draw_x = parent_rectangle.x;
        second_child.draw_w = parent_rectangle.w;
    }
    rectangles.splice(chosen_index, 1, first_child, second_child);
}

function merge_rectangles() {
    pairs = new Array();
    for (i = 0; i < rectangles.length; i++) {
        for (j = i + 1; j < rectangles.length; j++) {
            if (rectangles[i].parent != null && rectangles[i].parent == rectangles[j].parent && rectangles[i].merging == false && rectangles[j].merging == false) {
                pairs.push([i, j]);
            }
        }
    }
    if (pairs.length == 0) {
        return;
    }

    pair = random(pairs);
    first_child = rectangles[pair[0]];
    second_child = rectangles[pair[1]];
    parent_rectangle = first_child.parent;
    if (first_child.x > parent_rectangle.x || first_child.y > parent_rectangle.y) {
        first_child = rectangles[pair[1]];
        second_child = rectangles[pair[0]];
    }
    if (second_child.x > parent_rectangle.x) {
        second_child.x = parent_rectangle.x + parent_rectangle.w;
        second_child.w = 0;
    } else {
        second_child.y = parent_rectangle.y + parent_rectangle.h;
        second_child.h = 0;
    }
    first_child.x = parent_rectangle.x;
    first_child.y = parent_rectangle.y;
    first_child.w = parent_rectangle.w;
    first_child.h = parent_rectangle.h;
    first_child.merging = true;
    second_child.merging = true;
    second_child.shrinking = true;
}

function background_5() {
    if (run_once == false) {
        background(backR, backG, backB);
        flow_particles = new Array();
        num_particles = map(width * height, 0, 2000000, 100, 500);
        for (i = 0; i < num_particles; i++) {
            flow_particles.push(create_flow_particle());
        }
        noise_offset = random(1000);
        run_once = true;
    }

    noStroke();
    fill(backR, backG, backB, 8);
    rect(0, 0, width, height);

    noise_offset += 0.0012;
    strokeWeight(3);
    for (i = 0; i < flow_particles.length; i++) {
        particle = flow_particles[i];
        angle = noise(particle.x * 0.0022, particle.y * 0.0022, noise_offset) * TWO_PI * 2;
        new_x = particle.x + cos(angle) * particle.speed;
        new_y = particle.y + sin(angle) * particle.speed;
        stroke(particle.r, particle.g, particle.b, 240);
        line(particle.x, particle.y, new_x, new_y);
        particle.x = new_x;
        particle.y = new_y;
        particle.age++;
        if (particle.x < 0 || particle.x > width || particle.y < 0 || particle.y > height || particle.age > particle.life) {
            flow_particles[i] = create_flow_particle();
        }
    }
}

function create_flow_particle() {
    flow_particle = { x: random(0, width), y: random(0, height), speed: random(0.65, 1.75), age: 0, life: random(200, 600), color_indx: random() };
    random_color = pick_color_random(flow_particle.color_indx);
    flow_particle.r = random_color[0];
    flow_particle.g = random_color[1];
    flow_particle.b = random_color[2];
    return flow_particle;
}

function background_7() {
    if (run_once == false) {
        ripples = new Array();
        ripple_timer = 0;
        dot_spacing = 14;
        run_once = true;
    }

    background(backR, backG, backB);

    ripple_timer++;
    if (ripple_timer > 70) {
        ripple_timer = 0;
        ripples.push({ x: random(0, width), y: random(0, height), radius: 0, speed: random(0.75, 1.25), max_radius: random(400, 800) });
    }

    for (i = ripples.length - 1; i >= 0; i--) {
        ripples[i].radius += ripples[i].speed;
        if (ripples[i].radius > ripples[i].max_radius) {
            ripples.splice(i, 1);
        }
    }

    noStroke();
    for (x = dot_spacing / 2; x < width; x += dot_spacing) {
        for (y = dot_spacing / 2; y < height; y += dot_spacing) {
            wave_height = 0;
            for (i = 0; i < ripples.length; i++) {
                ripple = ripples[i];
                gap = dist(x, y, ripple.x, ripple.y) - ripple.radius;
                if (abs(gap) < 90) {
                    wave_height += cos(gap * 0.1) * (1 - abs(gap) / 90) * (1 - ripple.radius / ripple.max_radius);
                }
            }
            if (wave_height > 0.1) {
                fill(C1.r, C1.g, C1.b, 200);
                circle(x, y, min(wave_height * 1.5, 1) * dot_spacing);
            } else if (wave_height < -0.1) {
                fill(C3.r, C3.g, C3.b, 200);
                circle(x, y, min(-wave_height * 1.5, 1) * dot_spacing);
            }
        }
    }
}

function background_8() {
    if (run_once == false) {
        cell_size = 32;
        maze_columns = floor(width / cell_size);
        maze_rows = floor(height / cell_size);
        maze_offset_x = (width - maze_columns * cell_size) / 2;
        maze_offset_y = (height - maze_rows * cell_size) / 2;
        maze_cells = new Array();
        for (row = 0; row < maze_rows; row++) {
            for (column = 0; column < maze_columns; column++) {
                maze_cells.push({ row: row, column: column, walls: [true, true, true, true], visited: false });
            }
        }
        maze_stack = [0];
        maze_cells[0].visited = true;
        runners = new Array();
        run_once = true;
    }

    for (step = 0; step < 12 && maze_stack.length > 0; step++) {
        current_cell = maze_stack[maze_stack.length - 1];
        options = new Array();
        neighbor_list = maze_neighbors(current_cell);
        for (i = 0; i < neighbor_list.length; i++) {
            if (maze_cells[neighbor_list[i].index].visited == false) {
                options.push(neighbor_list[i]);
            }
        }
        if (options.length == 0) {
            maze_stack.pop();
        } else {
            next = random(options);
            maze_cells[current_cell].walls[next.direction] = false;
            maze_cells[next.index].walls[(next.direction + 2) % 4] = false;
            maze_cells[next.index].visited = true;
            maze_stack.push(next.index);
        }
    }

    if (maze_stack.length == 0 && runners.length == 0) {
        num_runners = maze_cells.length / 25;
        for (i = 0; i < num_runners; i++) {
            runner = { cell: floor(random(0, maze_cells.length)), next_cell: 0, direction: floor(random(0, 4)), progress: 0, speed: random(0.05, 0.12), color_indx: random(0, 0.75) };
            random_color = pick_color_random(runner.color_indx);
            runner.r = random_color[0];
            runner.g = random_color[1];
            runner.b = random_color[2];
            pick_next_cell(runner);
            runners.push(runner);
        }
    }

    background(backR, backG, backB);
    stroke(C1.r, C1.g, C1.b, 170);
    strokeWeight(3);
    for (i = 0; i < maze_cells.length; i++) {
        maze_cell = maze_cells[i];
        if (maze_cell.visited == false) {
            continue;
        }
        x = maze_offset_x + maze_cell.column * cell_size;
        y = maze_offset_y + maze_cell.row * cell_size;
        if (maze_cell.walls[0]) {
            line(x, y, x + cell_size, y);
        }
        if (maze_cell.walls[1]) {
            line(x + cell_size, y, x + cell_size, y + cell_size);
        }
        if (maze_cell.walls[2]) {
            line(x, y + cell_size, x + cell_size, y + cell_size);
        }
        if (maze_cell.walls[3]) {
            line(x, y, x, y + cell_size);
        }
    }

    noStroke();
    for (i = 0; i < runners.length; i++) {
        runner = runners[i];
        runner.progress += runner.speed;
        if (runner.progress >= 1) {
            runner.progress = 0;
            runner.cell = runner.next_cell;
            pick_next_cell(runner);
        }
        from_cell = maze_cells[runner.cell];
        to_cell = maze_cells[runner.next_cell];
        x = maze_offset_x + (lerp(from_cell.column, to_cell.column, runner.progress) + 0.5) * cell_size;
        y = maze_offset_y + (lerp(from_cell.row, to_cell.row, runner.progress) + 0.5) * cell_size;
        fill(runner.r, runner.g, runner.b);
        circle(x, y, cell_size * 0.5);
    }
}

function pick_next_cell(runner) {
    let open_list = new Array();
    let neighbor_list = maze_neighbors(runner.cell);
    for (let k = 0; k < neighbor_list.length; k++) {
        if (maze_cells[runner.cell].walls[neighbor_list[k].direction] == false) {
            open_list.push(neighbor_list[k]);
        }
    }
    let next = random(open_list);
    while (open_list.length > 1 && next.direction == (runner.direction + 2) % 4) {
        next = random(open_list);
    }
    runner.direction = next.direction;
    runner.next_cell = next.index;
}

function maze_neighbors(index) {
    let row = floor(index / maze_columns);
    let column = index % maze_columns;
    let neighbor_list = new Array();
    if (row > 0) {
        neighbor_list.push({ index: index - maze_columns, direction: 0 });
    }
    if (column < maze_columns - 1) {
        neighbor_list.push({ index: index + 1, direction: 1 });
    }
    if (row < maze_rows - 1) {
        neighbor_list.push({ index: index + maze_columns, direction: 2 });
    }
    if (column > 0) {
        neighbor_list.push({ index: index - 1, direction: 3 });
    }
    return neighbor_list;
}
