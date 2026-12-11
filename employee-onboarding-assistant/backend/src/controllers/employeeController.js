const employeeService = require('../services/employeeService');

async function getEmployees(req, res, next) {
  try {
    const employees = await employeeService.listEmployees(req.user, req.query);
    res.status(200).json({ success: true, data: employees });
  } catch (error) {
    next(error);
  }
}

async function getManagers(req, res, next) {
  try {
    const managers = await employeeService.listManagers();
    res.status(200).json({ success: true, data: managers });
  } catch (error) {
    next(error);
  }
}

async function getEmployee(req, res, next) {
  try {
    const employee = await employeeService.getEmployeeById(req.user, req.params.id);
    res.status(200).json({ success: true, data: employee });
  } catch (error) {
    next(error);
  }
}

async function createEmployee(req, res, next) {
  try {
    const employee = await employeeService.createEmployee(req.body);
    res.status(201).json({
      success: true,
      message: 'Employee created successfully.',
      data: employee,
    });
  } catch (error) {
    next(error);
  }
}

async function updateEmployee(req, res, next) {
  try {
    const employee = await employeeService.updateEmployee(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Employee updated successfully.',
      data: employee,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteEmployee(req, res, next) {
  try {
    const result = await employeeService.deleteEmployee(req.user, req.params.id);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getEmployees,
  getManagers,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
};
