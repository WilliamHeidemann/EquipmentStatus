### Table of Contents
- [Declaration of AI](#declaration-of-ai)
- [Architecture Diagram](#architecture)
- [How to run the solution](#how-to-run-the-solution)
- [Important assumptions](#important-assumptions)
- [I deliberately did not implement](#i-deliberately-did-not-implement)
- [Future work](#future-work)

# Declaration of AI

AI has not written any parts of the backend solution. I used an agent for research purposes along with reading official .NET documentation. The frontend webapp was built as the final piece of the puzzle and was written entirely by AI based on my feature requests and endpoints in the API. 

# Architecture Diagram
My solution includes the following projects:
![Architecture](Architecture.png)

# How to run the solution

### Clone the repo

git clone https://github.com/WilliamHeidemann/EquipmentStatus.git

All commands are run from the root of the repository.

### Run Unit Tests
dotnet test EquipmentStatusBackend/EquipmentStatus.Tests/EquipmentStatus.Tests.csproj

### Seed SQLite database with dummy data
dotnet run --project EquipmentStatusBackend/EquipmentStatus.CLI/EquipmentStatus.CLI.csproj

### Start the API to accept requests
dotnet run --project EquipmentStatusBackend/EquipmentStatus.API/EquipmentStatus.API.csproj

### Run the web app on localhost:3000
npm start --prefix EquipmentStatusWebApp


# Important assumptions

The API and web app run locally. The web app only works when the API is also running. 

The solution was built and tested with the following versions:

- dotnet 11.0.100
- Node.js v26.12.1
- npm v11.20.0

# I deliberately did not implement

- Authentication and authorization
- Logging
- CI/CD
- Cloud deployment

# Future work

Firstly, I would deploy the solution to a cloud provider such as AWS. I would also implement authentication and authorization.

Then I would align the application better to the needs of the user. I would do this with user interviews and app telemetry. 

I expect availability to be the most important metric. However, I also expect traffic to the application to be low, so I would not worry about scaling the application. 

I would also expect maintainability to be important and for many new feature requests to come in. I would implement a CI/CD pipeline and IAC to make deployment frictionless. Finally, I would extend the test suite to include more unit tests and integration tests, as well as implement logging and alerting.