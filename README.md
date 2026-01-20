# NurseryHub - Agricultural Marketplace

A comprehensive Spring Boot web application for buying, selling, and auctioning agricultural products with a modern frontend built using vanilla JavaScript.

## Features

- **Shop**: Browse and purchase agricultural products
- **Auctions**: Participate in live auctions for equipment and produce
- **Information Hub**: Access agricultural tips, guides, and best practices
- **Seller Dashboard**: Manage products, orders, and auctions
- **User Authentication**: Secure login and registration
- **Shopping Cart**: Easy checkout process
- **Responsive Design**: Works on all devices

## Technology Stack

### Backend
- **Framework**: Spring Boot 3.5.7
- **Java Version**: 25
- **Database**: MySQL 8.0
- **Connection Pool**: HikariCP
- **ORM**: Spring Data JPA (Hibernate)
- **Build Tool**: Maven

### Frontend
- **JavaScript**: Vanilla ES6+
- **CSS**: Modern CSS with custom properties
- **Architecture**: Component-based with modular design
- **State Management**: Custom state manager
- **Routing**: Client-side routing
- **Template Engine**: Thymeleaf

## Project Structure

```
nurseryhub/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/nursery/nurseryhub/
│   │   │       └── NurseryhubApplication.java
│   │   └── resources/
│   │       ├── application.properties
│   │       ├── static/
│   │       │   ├── css/
│   │       │   │   ├── main.css
│   │       │   │   └── pages/
│   │       │   └── js/
│   │       │       ├── components/
│   │       │       ├── core/
│   │       │       ├── data/
│   │       │       └── pages/
│   │       └── templates/
│   └── test/
│       └── java/
├── target/
├── pom.xml
└── README.md
```

## Prerequisites

- **Java 25** or higher
- **MySQL 8.0** or higher
- **Maven 3.6+**

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nurseryhub
   ```

2. **Configure Database**
   
   Create a MySQL database (optional - auto-created on first run):
   ```sql
   CREATE DATABASE nurseryhub;
   ```

   Update `src/main/resources/application.properties` with your MySQL credentials:
   ```properties
   spring.datasource.username=your_username
   spring.datasource.password=your_password
   ```

3. **Build the project**
   ```bash
   ./mvnw clean install
   ```

4. **Run the application**
   ```bash
   ./mvnw spring-boot:run
   ```

   Or run the JAR file:
   ```bash
   java -jar target/nurseryhub-0.0.1-SNAPSHOT.jar
   ```

## Configuration

### Application Properties

Key configurations in `application.properties`:

```properties
# Server Configuration
server.port=8080

# Database Configuration
spring.datasource.url=jdbc:mysql://localhost:3306/nurseryhub?createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=

# HikariCP Connection Pool
spring.datasource.hikari.minimum-idle=5
spring.datasource.hikari.maximum-pool-size=20
spring.datasource.hikari.connection-timeout=30000

# JPA/Hibernate
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

# Logging
logging.level.root=ERROR
logging.level.com.nursery.nurseryhub=INFO
```

## Access URLs

After starting the application:

- **Local**: http://localhost:8080
- **External**: http://[your-local-ip]:8080

The application will display these URLs on startup.

## API Documentation

(To be added as endpoints are developed)

## Development

### Running Tests

```bash
./mvnw test
```

### Building for Production

```bash
./mvnw clean package -DskipTests
```

## Project Components

### Frontend Components
- **Navbar**: Navigation component
- **Footer**: Footer component
- **ProductCard**: Product display card
- **ShopCard**: Shop listing card
- **AuctionCard**: Auction item card
- **Modal**: Reusable modal dialog
- **SearchBar**: Search functionality
- **Slider**: Image carousel

### Pages
- Home, Shop, Product Details
- Auction List, Auction Detail
- Information Hub
- Login, Register
- Seller Dashboard
- Shopping Cart, Payment
- About Page

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the Apache License 2.0.

## Support

For support, email [your-email] or open an issue in the repository.

## Acknowledgments

- Spring Boot Team
- Inspiration from various agricultural marketplaces