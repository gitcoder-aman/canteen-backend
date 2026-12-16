package com.campus.canteen.config;

import com.campus.canteen.entity.*;
import com.campus.canteen.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CounterRepository counterRepository;
    private final CategoryRepository categoryRepository;
    private final MenuItemRepository menuItemRepository;
    private final PickupSlotRepository pickupSlotRepository;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           CounterRepository counterRepository,
                           CategoryRepository categoryRepository,
                           MenuItemRepository menuItemRepository,
                           PickupSlotRepository pickupSlotRepository,
                           OrderRepository orderRepository,
                           PaymentRepository paymentRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.counterRepository = counterRepository;
        this.categoryRepository = categoryRepository;
        this.menuItemRepository = menuItemRepository;
        this.pickupSlotRepository = pickupSlotRepository;
        this.orderRepository = orderRepository;
        this.paymentRepository = paymentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // 1. Seed Counters
        Counter c1 = ensureCounter("South Indian Counter", "Fresh dosas, idlis, vadas and traditional South Indian tiffins");
        Counter c2 = ensureCounter("Chinese & Fast Food Counter", "Wok-tossed noodles, fried rice, manchurian and wraps");
        Counter c3 = ensureCounter("Beverages & Snacks Counter", "Hot filter coffee, chai, fresh juices and crispy samosas");
        Counter c4 = ensureCounter("Bakery & Desserts Counter", "Pastries, chocolate brownies, puffs and desserts");

        // 2. Seed 20 Categories
        Category catBreakfast = ensureCategory("Breakfast", "Morning tiffins and energy starters");
        Category catLunch = ensureCategory("Lunch / Meals", "Nutritious and fulfilling afternoon combos");
        Category catSnacks = ensureCategory("Snacks", "Quick bites and evening refreshments");
        Category catDrinks = ensureCategory("Beverages", "Hot & cold refreshing beverages");
        Category catDesserts = ensureCategory("Desserts", "Sweet treats and pastries");
        Category catSouthTiffins = ensureCategory("South Indian Tiffins", "Crispy dosas, idli, uttapam and pongal");
        ensureCategory("North Indian Curries", "Rich paneer gravies, dal makhani and rotis");
        Category catChinese = ensureCategory("Chinese & Noodles", "Hakka noodles, chilli paneer and manchurian");
        ensureCategory("Fried Rice & Bowls", "Wok-tossed schezwan rice and meal bowls");
        Category catRolls = ensureCategory("Rolls & Wraps", "Kathi rolls, paneer wraps and frankies");
        Category catSandwiches = ensureCategory("Burgers & Sandwiches", "Grilled sandwiches, burgers and toasties");
        Category catJuices = ensureCategory("Fresh Juices & Shakes", "Seasonal fruit juices and thick milkshakes");
        ensureCategory("Hot Tea & Coffee", "Filter coffee, masala chai and green tea");
        Category catBakery = ensureCategory("Bakery & Pastries", "Freshly baked croissants, muffins and puffs");
        ensureCategory("Healthy Salads & Fruits", "Fresh fruit bowls and sprout salads");
        ensureCategory("Combo Meals", "Value student meal combos");
        ensureCategory("Ice Creams", "Chilled scoops and sundaes");
        Category catChaats = ensureCategory("Street Food & Chaats", "Pani puri, bhel puri and aloo chaat");
        Category catBiryani = ensureCategory("Biryani & Pulao", "Hyderabadi biryani and spiced rice dishes");
        ensureCategory("Evening Specials", "Daily rotating campus evening snacks");

        // 3. Seed Pickup Slots if empty
        if (pickupSlotRepository.count() == 0) {
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(8, 30), LocalTime.of(9, 0), "08:30 AM - 09:00 AM (Breakfast 1)", 25));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(9, 0), LocalTime.of(9, 30), "09:00 AM - 09:30 AM (Breakfast 2)", 25));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(12, 0), LocalTime.of(12, 30), "12:00 PM - 12:30 PM (Lunch 1)", 30));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(12, 30), LocalTime.of(13, 0), "12:30 PM - 01:00 PM (Lunch 2)", 30));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(13, 0), LocalTime.of(13, 30), "01:00 PM - 01:30 PM (Lunch 3)", 30));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(16, 0), LocalTime.of(16, 30), "04:00 PM - 04:30 PM (Evening Snacks 1)", 25));
            pickupSlotRepository.save(new PickupSlot(LocalTime.of(16, 30), LocalTime.of(17, 0), "04:30 PM - 05:00 PM (Evening Snacks 2)", 25));
        }

        // 4. Seed 20+ Users across ALL Roles
        // --- ADMIN ROLE (3) ---
        ensureUser("Canteen Administrator", "admin@canteen.edu", "Admin@123", Role.ADMIN, null);
        ensureUser("Operations Supervisor", "supervisor@canteen.edu", "Admin@123", Role.ADMIN, null);
        ensureUser("Campus Canteen Manager", "manager@canteen.edu", "Admin@123", Role.ADMIN, null);

        // --- STAFF ROLE (6 across all 4 Counters) ---
        ensureUser("Ramesh (South Counter)", "staff.south@canteen.edu", "Staff@123", Role.STAFF, c1);
        ensureUser("Lakshmi (South Counter)", "staff.south2@canteen.edu", "Staff@123", Role.STAFF, c1);
        ensureUser("Chen (Chinese Counter)", "staff.chinese@canteen.edu", "Staff@123", Role.STAFF, c2);
        ensureUser("Arjun (Chinese Counter)", "staff.chinese2@canteen.edu", "Staff@123", Role.STAFF, c2);
        ensureUser("Sunita (Beverages Counter)", "staff.beverages@canteen.edu", "Staff@123", Role.STAFF, c3);
        ensureUser("Vikram (Bakery Counter)", "staff.bakery@canteen.edu", "Staff@123", Role.STAFF, c4);

        // --- STUDENT ROLE (11+ Students) ---
        User s1 = ensureUser("Aman Kumar (25MCMC20)", "aman@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s2 = ensureUser("S. Rajanikanth (25MCMC19)", "rajanikanth@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s3 = ensureUser("Ananya Verma (25MCMC12)", "ananya@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s4 = ensureUser("Karthik Reddy (25MCMC05)", "karthik@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s5 = ensureUser("Meera Nair (25MCMC31)", "meera@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s6 = ensureUser("Rohit Sharma (25MCMC08)", "rohit@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s7 = ensureUser("Divya Krishnan (25MCMC14)", "divya@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s8 = ensureUser("Siddharth Rao (25MCMC22)", "siddharth@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s9 = ensureUser("Neha Patel (25MCMC27)", "neha@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s10 = ensureUser("Varun Menon (25MCMC03)", "varun@uohyd.ac.in", "Student@123", Role.STUDENT, null);
        User s11 = ensureUser("Pooja Deshmukh (25MCMC16)", "pooja@uohyd.ac.in", "Student@123", Role.STUDENT, null);

        // 5. Seed 22 Menu Items (Idempotent by item name)
        Set<String> existingItemNames = menuItemRepository.findAll().stream()
                .map(m -> m.getName().toLowerCase())
                .collect(Collectors.toSet());

        ensureMenuItem(existingItemNames, "Masala Dosa", "Crispy golden crepe filled with spiced potato masala, served with coconut chutney & sambar", 50.00, catBreakfast, c1, 40, "/images/menu/masala_dosa.jpg");
        ensureMenuItem(existingItemNames, "Idli Vada Combo", "Steamed fluffy rice cakes paired with crispy medu vada and hot flavorful sambar", 40.00, catBreakfast, c1, 35, "/images/menu/idli_vada_combo.jpg");
        ensureMenuItem(existingItemNames, "Paneer Butter Masala Meal", "Cottage cheese cubes in rich tomato gravy served with 2 butter naans or basmati rice", 110.00, catLunch, c1, 25, "/images/menu/paneer_butter_masala.jpg");
        ensureMenuItem(existingItemNames, "Veg Hakka Noodles", "Stir-fried wok noodles with shredded cabbage, bell peppers, carrots and spring onions", 75.00, catLunch, c2, 30, "/images/menu/veg_hakka_noodles.jpg");
        ensureMenuItem(existingItemNames, "Schezwan Fried Rice", "Spicy wok-tossed jasmine rice with chili paste, crunchy veggies and aromatics", 80.00, catLunch, c2, 30, "/images/menu/schezwan_fried_rice.jpg");
        ensureMenuItem(existingItemNames, "Veg Manchurian Gravy", "Crispy vegetable dumplings simmered in tangy soy-garlic chili gravy", 85.00, catLunch, c2, 20, "/images/menu/veg_manchurian.jpg");
        ensureMenuItem(existingItemNames, "Special Filter Coffee", "South Indian chicory-infused decoction brewed fresh with frothy milk", 20.00, catDrinks, c3, 60, "/images/menu/filter_coffee.jpg");
        ensureMenuItem(existingItemNames, "Masala Chai", "Cardamom and ginger infused hot campus tea", 15.00, catDrinks, c3, 80, "/images/menu/masala_chai.jpg");
        ensureMenuItem(existingItemNames, "Crispy Samosa (2 pcs)", "Deep-fried golden triangular pastry stuffed with spiced potato and peas", 25.00, catSnacks, c3, 45, "/images/menu/crispy_samosa.jpg");
        ensureMenuItem(existingItemNames, "Chilled Cold Coffee", "Blended espresso with chilled milk and a scoop of vanilla ice cream", 45.00, catDrinks, c3, 30, "/images/menu/cold_coffee.jpg");
        ensureMenuItem(existingItemNames, "Chocolate Fudge Brownie", "Warm gooey dark chocolate brownie loaded with roasted walnuts", 55.00, catDesserts, c4, 20, "/images/menu/chocolate_brownie.jpg");
        ensureMenuItem(existingItemNames, "Veg Puff", "Flaky layered pastry packed with seasoned curried potato filling", 20.00, catSnacks, c4, 30, "/images/menu/veg_puff.jpg");

        // 10 Additional Menu Items (Total = 22)
        ensureMenuItem(existingItemNames, "Plain Butter Uttapam", "Thick fluffy rice pancake topped with diced onions, tomatoes and fresh coriander", 55.00, catSouthTiffins, c1, 30, "/images/menu/butter_uttapam.jpg");
        ensureMenuItem(existingItemNames, "Hyderabadi Veg Biryani", "Fragrant basmati rice slow-cooked with seasonal vegetables, saffron and mint", 120.00, catBiryani, c1, 25, "/images/menu/veg_biryani.jpg");
        ensureMenuItem(existingItemNames, "Paneer Tikka Roll", "Char-grilled spiced paneer cubes wrapped in warm flaky paratha with mint chutney", 90.00, catRolls, c2, 28, "/images/menu/paneer_tikka_roll.jpg");
        ensureMenuItem(existingItemNames, "Chilli Paneer Dry", "Crispy cottage cheese tossed with bell peppers, garlic and spicy soy glaze", 95.00, catChinese, c2, 22, "/images/menu/chilli_paneer.jpg");
        ensureMenuItem(existingItemNames, "Cheese Grilled Sandwich", "Toasted multigrain sandwich stuffed with melted mozzarella, sweet corn and herbs", 60.00, catSandwiches, c3, 35, "/images/menu/grilled_sandwich.jpg");
        ensureMenuItem(existingItemNames, "Fresh Watermelon Juice", "Chilled cold-pressed watermelon juice with a hint of black salt and mint", 40.00, catJuices, c3, 40, "/images/menu/watermelon_juice.jpg");
        ensureMenuItem(existingItemNames, "Pani Puri (6 pcs)", "Crisp semolina puris filled with spiced potatoes, chickpeas and tangy tamarind water", 35.00, catChaats, c3, 50, "/images/menu/pani_puri.jpg");
        ensureMenuItem(existingItemNames, "Butter Croissant", "Golden flaky French-style crescent pastry baked with pure butter", 45.00, catBakery, c4, 25, "/images/menu/butter_croissant.jpg");
        ensureMenuItem(existingItemNames, "Vanilla Choco Chip Muffin", "Soft sponge muffin studded with rich dark chocolate chips", 40.00, catBakery, c4, 30, "/images/menu/choco_chip_muffin.jpg");
        ensureMenuItem(existingItemNames, "Mango Milkshake", "Creamy Alphonso mango milkshake topped with diced fresh mango", 55.00, catJuices, c3, 25, "/images/menu/mango_milkshake.jpg");

        // 6. Seed 20 Orders & 30+ OrderItems if orders table has fewer than 20 rows
        if (orderRepository.count() < 20) {
            seedSampleOrders(List.of(s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11));
        }

        System.out.println(">>> DataInitializer: Successfully verified/seeded 20+ records across users, categories, menu_items, orders & order_items!");
    }

    private Counter ensureCounter(String name, String description) {
        return counterRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> counterRepository.save(new Counter(name, description)));
    }

    private Category ensureCategory(String name, String description) {
        return categoryRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> categoryRepository.save(new Category(name, description)));
    }

    private User ensureUser(String name, String email, String rawPassword, Role role, Counter counter) {
        return userRepository.findByEmail(email)
                .orElseGet(() -> userRepository.save(
                        new User(name, email, passwordEncoder.encode(rawPassword), role, counter)
                ));
    }

    private void ensureMenuItem(Set<String> existingNames, String name, String description, double price,
                                Category category, Counter counter, int stock, String imageUrl) {
        if (!existingNames.contains(name.toLowerCase())) {
            menuItemRepository.save(new MenuItem(name, description, price, category, counter, stock, imageUrl));
            existingNames.add(name.toLowerCase());
        }
    }

    private void seedSampleOrders(List<User> students) {
        List<PickupSlot> slots = pickupSlotRepository.findAll();
        List<MenuItem> items = menuItemRepository.findAll();
        if (slots.isEmpty() || items.size() < 12) return;

        String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        OrderStatus[] statuses = {
                OrderStatus.COLLECTED, OrderStatus.COLLECTED, OrderStatus.COLLECTED, OrderStatus.COLLECTED,
                OrderStatus.READY, OrderStatus.READY, OrderStatus.READY,
                OrderStatus.PREPARING, OrderStatus.PREPARING, OrderStatus.PREPARING,
                OrderStatus.ACCEPTED, OrderStatus.ACCEPTED, OrderStatus.ACCEPTED,
                OrderStatus.PLACED, OrderStatus.PLACED, OrderStatus.PLACED, OrderStatus.PLACED,
                OrderStatus.CANCELLED, OrderStatus.CANCELLED, OrderStatus.COLLECTED
        };

        for (int i = 0; i < 20; i++) {
            String ordNum = String.format("ORD-%s-%04d", datePrefix, 9001 + i);
            User student = students.get(i % students.size());
            PickupSlot slot = slots.get(i % slots.size());
            OrderStatus status = statuses[i];
            String payStatus = (status == OrderStatus.CANCELLED) ? "FAILED" : "PAID";
            String cancelReason = (status == OrderStatus.CANCELLED) ? "Student cancelled before preparation" : null;

            MenuItem itemA = items.get(i % items.size());
            MenuItem itemB = items.get((i + 5) % items.size());
            List<MenuItem> ordItems = (i % 3 == 0) ? List.of(itemA) : List.of(itemA, itemB);
            List<Integer> qtys = (i % 3 == 0) ? List.of(2) : List.of(1, (i % 2) + 1);

            createSeedOrder(student, slot, status, ordNum, "pi_seed_txn_" + (9001 + i), payStatus,
                    ordItems, qtys, LocalDateTime.now().minusMinutes((20 - i) * 12L), cancelReason);
        }
    }

    private void createSeedOrder(User student, PickupSlot slot, OrderStatus status,
                                 String orderNumber, String paymentRef, String paymentStatus,
                                 List<MenuItem> menuItems, List<Integer> quantities,
                                 LocalDateTime createdAt, String cancelReason) {
        if (orderRepository.findByOrderNumber(orderNumber).isPresent()) return;

        Order order = new Order();
        order.setOrderNumber(orderNumber);
        order.setStudent(student);
        order.setPickupSlot(slot);
        order.setStatus(status);
        order.setCancelReason(cancelReason);
        order.setCreatedAt(createdAt);
        order.setUpdatedAt(createdAt);

        double total = 0;
        for (int i = 0; i < menuItems.size(); i++) {
            MenuItem mi = menuItems.get(i);
            int qty = quantities.get(i);
            OrderItem oi = new OrderItem(order, mi, qty, mi.getPrice());
            order.addItem(oi);
            total += oi.getItemTotal();
        }
        order.setTotalAmount(total);
        Order saved = orderRepository.save(order);

        Payment payment = new Payment(saved, paymentRef, "STRIPE_TEST", paymentStatus, total);
        payment.setCreatedAt(createdAt);
        paymentRepository.save(payment);
    }
}
