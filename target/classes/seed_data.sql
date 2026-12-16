-- =============================================================================
-- Campus Canteen Pre-Ordering & Queue Management System
-- Raw SQL Seed Data Script (MySQL 8.4)
-- Includes ~20+ records across users (all roles), categories, menu_items,
-- orders (orderdb), and order_items.
-- Note: DataInitializer.java automatically seeds this data on startup using
--       BCrypt password hashing.
-- =============================================================================

USE canteen_db;

-- 1. Counters (4)
INSERT IGNORE INTO counters (name, description, active, created_at) VALUES
('South Indian Counter', 'Fresh dosas, idlis, vadas and traditional South Indian tiffins', 1, NOW()),
('Chinese & Fast Food Counter', 'Wok-tossed noodles, fried rice, manchurian and wraps', 1, NOW()),
('Beverages & Snacks Counter', 'Hot filter coffee, chai, fresh juices and crispy samosas', 1, NOW()),
('Bakery & Desserts Counter', 'Pastries, chocolate brownies, puffs and desserts', 1, NOW());

-- 2. Categories (20)
INSERT IGNORE INTO categories (name, description, active, created_at) VALUES
('Breakfast', 'Morning tiffins and energy starters', 1, NOW()),
('Lunch / Meals', 'Nutritious and fulfilling afternoon combos', 1, NOW()),
('Snacks', 'Quick bites and evening refreshments', 1, NOW()),
('Beverages', 'Hot & cold refreshing beverages', 1, NOW()),
('Desserts', 'Sweet treats and pastries', 1, NOW()),
('South Indian Tiffins', 'Crispy dosas, idli, uttapam and pongal', 1, NOW()),
('North Indian Curries', 'Rich paneer gravies, dal makhani and rotis', 1, NOW()),
('Chinese & Noodles', 'Hakka noodles, chilli paneer and manchurian', 1, NOW()),
('Fried Rice & Bowls', 'Wok-tossed schezwan rice and meal bowls', 1, NOW()),
('Rolls & Wraps', 'Kathi rolls, paneer wraps and frankies', 1, NOW()),
('Burgers & Sandwiches', 'Grilled sandwiches, burgers and toasties', 1, NOW()),
('Fresh Juices & Shakes', 'Seasonal fruit juices and thick milkshakes', 1, NOW()),
('Hot Tea & Coffee', 'Filter coffee, masala chai and green tea', 1, NOW()),
('Bakery & Pastries', 'Freshly baked croissants, muffins and puffs', 1, NOW()),
('Healthy Salads & Fruits', 'Fresh fruit bowls and sprout salads', 1, NOW()),
('Combo Meals', 'Value student meal combos', 1, NOW()),
('Ice Creams', 'Chilled scoops and sundaes', 1, NOW()),
('Street Food & Chaats', 'Pani puri, bhel puri and aloo chaat', 1, NOW()),
('Biryani & Pulao', 'Hyderabadi biryani and spiced rice dishes', 1, NOW()),
('Evening Specials', 'Daily rotating campus evening snacks', 1, NOW());

-- 3. Pickup Slots (7)
INSERT IGNORE INTO pickup_slots (start_time, end_time, slot_name, max_capacity, active) VALUES
('08:30:00', '09:00:00', '08:30 AM - 09:00 AM (Breakfast 1)', 25, 1),
('09:00:00', '09:30:00', '09:00 AM - 09:30 AM (Breakfast 2)', 25, 1),
('12:00:00', '12:30:00', '12:00 PM - 12:30 PM (Lunch 1)', 30, 1),
('12:30:00', '13:00:00', '12:30 PM - 01:00 PM (Lunch 2)', 30, 1),
('13:00:00', '13:30:00', '01:00 PM - 01:30 PM (Lunch 3)', 30, 1),
('16:00:00', '16:30:00', '04:00 PM - 04:30 PM (Evening Snacks 1)', 25, 1),
('16:30:00', '17:00:00', '04:30 PM - 05:00 PM (Evening Snacks 2)', 25, 1);

-- 4. Users across ALL Roles (20+)
INSERT IGNORE INTO users (name, email, password, role, counter_id, active, created_at) VALUES
('Canteen Administrator', 'admin@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'ADMIN', NULL, 1, NOW()),
('Operations Supervisor', 'supervisor@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'ADMIN', NULL, 1, NOW()),
('Campus Canteen Manager', 'manager@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'ADMIN', NULL, 1, NOW()),
('Ramesh (South Counter)', 'staff.south@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 1, 1, NOW()),
('Lakshmi (South Counter)', 'staff.south2@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 1, 1, NOW()),
('Chen (Chinese Counter)', 'staff.chinese@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 2, 1, NOW()),
('Arjun (Chinese Counter)', 'staff.chinese2@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 2, 1, NOW()),
('Sunita (Beverages Counter)', 'staff.beverages@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 3, 1, NOW()),
('Vikram (Bakery Counter)', 'staff.bakery@canteen.edu', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STAFF', 4, 1, NOW()),
('Aman Kumar (25MCMC20)', 'aman@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('S. Rajanikanth (25MCMC19)', 'rajanikanth@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Ananya Verma (25MCMC12)', 'ananya@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Karthik Reddy (25MCMC05)', 'karthik@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Meera Nair (25MCMC31)', 'meera@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Rohit Sharma (25MCMC08)', 'rohit@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Divya Krishnan (25MCMC14)', 'divya@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Siddharth Rao (25MCMC22)', 'siddharth@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Neha Patel (25MCMC27)', 'neha@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Varun Menon (25MCMC03)', 'varun@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW()),
('Pooja Deshmukh (25MCMC16)', 'pooja@uohyd.ac.in', '$2a$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'STUDENT', NULL, 1, NOW());
