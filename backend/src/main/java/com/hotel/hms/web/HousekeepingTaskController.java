package com.hotel.hms.web;

import com.hotel.hms.domain.TaskStatus;
import com.hotel.hms.dto.HousekeepingTaskRequest;
import com.hotel.hms.dto.HousekeepingTaskResponse;
import com.hotel.hms.service.HousekeepingTaskService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/housekeeping-tasks")
public class HousekeepingTaskController {

    private final HousekeepingTaskService taskService;

    public HousekeepingTaskController(HousekeepingTaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public List<HousekeepingTaskResponse> findAll(
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return taskService.findAll(status, date);
    }

    @GetMapping("/{id}")
    public HousekeepingTaskResponse findById(@PathVariable Long id) {
        return taskService.findById(id);
    }

    @PostMapping
    public ResponseEntity<HousekeepingTaskResponse> create(@Valid @RequestBody HousekeepingTaskRequest request) {
        HousekeepingTaskResponse created = taskService.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.taskId()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PutMapping("/{id}")
    public HousekeepingTaskResponse update(@PathVariable Long id,
                                           @Valid @RequestBody HousekeepingTaskRequest request) {
        return taskService.update(id, request);
    }

    @PostMapping("/{id}/start")
    public HousekeepingTaskResponse start(@PathVariable Long id) {
        return taskService.start(id);
    }

    /** Completion makes the room AVAILABLE (ready) when nothing else is open. */
    @PostMapping("/{id}/complete")
    public HousekeepingTaskResponse complete(@PathVariable Long id) {
        return taskService.complete(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        taskService.delete(id);
    }
}
